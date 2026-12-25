package com.digital.library.booksharing;

import static com.digital.library.booksharing.BookExchange.Status.*;
import static com.digital.library.booksharing.BookSharingContracts.*;

import com.digital.library.auth.AuthenticatedUser;
import com.digital.library.auth.AppUser;
import com.digital.library.auth.AppUserRepository;
import com.digital.library.auth.UserRole;
import java.math.BigDecimal;
import java.time.DateTimeException;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
class BookSharingService {
    private static final Duration AGREEMENT_WINDOW = Duration.ofDays(7);
    private static final Duration CONFIRMATION_WINDOW = Duration.ofHours(48);

    private final BookOfferRepository offers;
    private final OfferPhotoRepository photos;
    private final BookExchangeRepository exchanges;
    private final AppUserRepository users;
    private final List<UUID> members;

    BookSharingService(BookOfferRepository offers, OfferPhotoRepository photos, BookExchangeRepository exchanges,
                       AppUserRepository users,
                       @Value("${BOOK_SHARING_MEMBER_IDS:}") String memberIds) {
        this.offers = offers;
        this.photos = photos;
        this.exchanges = exchanges;
        this.users = users;
        this.members = java.util.Arrays.stream(memberIds.split(",")).map(String::strip)
                .filter(id -> !id.isEmpty()).map(UUID::fromString).distinct().toList();
    }

    @Transactional(readOnly = true)
    List<OfferView> listOffers(UUID member, boolean mine) {
        List<BookOffer> result = mine ? offers.findByOwnerIdOrderByCreatedAtDesc(member)
                : offers.findByStatusAndOwnerIdInOrderByCreatedAtDesc(BookOffer.Status.AVAILABLE, members);
        return result.stream().map(offer -> offerView(offer, member)).toList();
    }

    OfferView createOffer(UUID member, OfferInput input, byte[] photo) {
        BookOffer offer = new BookOffer();
        offer.ownerId = member;
        offer.title = input.title().strip();
        offer.author = input.author().strip();
        offer.isbn = input.isbn();
        offer.edition = input.edition();
        offer.grade = input.grade();
        offer.damageNotes = input.damageNotes().strip();
        offer.declaredValue = input.declaredValue();
        offer.pickupArea = input.pickupArea().strip();
        offer.createdAt = Instant.now();
        offer.hasPhoto = photo != null;
        offers.save(offer);
        if (photo != null) {
            photos.save(new OfferPhoto(offer.id, photo));
        }
        return offerView(offer, member);
    }

    @Transactional(readOnly = true)
    OfferView getOffer(UUID member, UUID id) {
        BookOffer offer = findOffer(id);
        if (!offer.ownerId.equals(member)
                && (offer.status != BookOffer.Status.AVAILABLE || !members.contains(offer.ownerId))) {
            throw missing();
        }
        return offerView(offer, member);
    }

    @Transactional(readOnly = true)
    byte[] photo(UUID member, UUID id, UUID exchangeId) {
        if (exchangeId == null) {
            getOffer(member, id);
        } else {
            BookExchange swap = findExchange(exchangeId);
            requireParticipant(swap, member);
            if (!swap.offeredCopyId.equals(id) && !swap.requestedCopyId.equals(id)) {
                throw missing();
            }
        }
        return photos.findById(id).orElseThrow(BookSharingService::missing).contents;
    }

    OfferView withdrawOffer(UUID member, UUID id) {
        BookOffer offer = lockOffer(id);
        if (!offer.ownerId.equals(member)) {
            throw missing();
        }
        requireAvailable(offer);
        offer.status = BookOffer.Status.WITHDRAWN;
        return offerView(offer, member);
    }

    @Transactional(readOnly = true)
    List<ExchangeSummary> listExchanges(UUID member) {
        return exchanges.findByInitiatorIdOrRecipientIdOrderByUpdatedAtDesc(member, member).stream()
                .map(swap -> new ExchangeSummary(swap.id, findOffer(swap.offeredCopyId).title,
                        findOffer(swap.requestedCopyId).title, swap.status, swap.recipientId.equals(member),
                        swap.updatedAt)).toList();
    }

    @Transactional(readOnly = true)
    ExchangeView getExchange(UUID member, UUID id) {
        BookExchange swap = findExchange(id);
        requireParticipant(swap, member);
        return view(swap, member, Instant.now());
    }

    ExchangeView propose(UUID member, Proposal input) {
        List<BookOffer> pair = lockPair(input.offeredCopyId(), input.requestedCopyId());
        BookOffer offered = pair.get(0);
        BookOffer requested = pair.get(1);
        if (!offered.ownerId.equals(member) || requested.ownerId.equals(member)
                || !members.contains(requested.ownerId)) {
            throw missing();
        }
        pair.forEach(BookSharingService::requireAvailable);
        Instant now = Instant.now();
        BookExchange swap = new BookExchange();
        swap.initiatorId = member;
        swap.recipientId = requested.ownerId;
        swap.offeredCopyId = offered.id;
        swap.requestedCopyId = requested.id;
        swap.initiatorAcceptedAt = now;
        swap.deadline = now.plus(AGREEMENT_WINDOW);
        swap.updatedAt = now;
        exchanges.save(swap);
        return view(swap, member, now);
    }

    ExchangeView counter(UUID member, UUID id, Counter input) {
        BookExchange swap = lockParticipantExchange(id, member);
        Instant now = Instant.now();
        requireTerms(swap, input.termsVersion(), now);
        boolean initiator = swap.initiatorId.equals(member);
        UUID current = initiator ? swap.offeredCopyId : swap.requestedCopyId;
        if (current.equals(input.replacementCopyId())) {
            throw conflict("Choose a different copy for your counteroffer");
        }
        List<BookOffer> pair = lockPair(input.replacementCopyId(), initiator ? swap.requestedCopyId : swap.offeredCopyId);
        if (!pair.getFirst().ownerId.equals(member)) {
            throw missing();
        }
        pair.forEach(BookSharingService::requireAvailable);
        if (initiator) {
            swap.offeredCopyId = input.replacementCopyId();
        } else {
            swap.requestedCopyId = input.replacementCopyId();
        }
        swap.termsVersion++;
        swap.initiatorAcceptedAt = initiator ? now : null;
        swap.recipientAcceptedAt = initiator ? null : now;
        swap.deadline = now.plus(AGREEMENT_WINDOW);
        return updated(swap, member, now);
    }

    ExchangeView accept(UUID member, UUID id, Terms input) {
        BookExchange swap = lockParticipantExchange(id, member);
        if (swap.status == AGREED && swap.termsVersion == input.termsVersion() && !due(swap, Instant.now())) {
            return view(swap, member, Instant.now());
        }
        Instant now = Instant.now();
        requireTerms(swap, input.termsVersion(), now);
        if (swap.initiatorId.equals(member)) {
            if (swap.initiatorAcceptedAt == null) {
                swap.initiatorAcceptedAt = now;
            }
        } else if (swap.recipientAcceptedAt == null) {
            swap.recipientAcceptedAt = now;
        }
        if (swap.initiatorAcceptedAt != null && swap.recipientAcceptedAt != null) {
            List<BookOffer> pair = lockPair(swap.offeredCopyId, swap.requestedCopyId);
            now = Instant.now();
            requireTerms(swap, input.termsVersion(), now);
            pair.forEach(BookSharingService::requireAvailable);
            pair.forEach(offer -> offer.status = BookOffer.Status.HELD);
            swap.status = AGREED;
            swap.deadline = now.plus(AGREEMENT_WINDOW);
        }
        return updated(swap, member, now);
    }

    ExchangeView proposePickup(UUID member, UUID id, PickupInput input) {
        BookExchange swap = lockParticipantExchange(id, member);
        Instant now = Instant.now();
        requireAction(swap, member, now, "proposePickup");
        requirePickupVersion(swap, input.pickupVersion());
        if (!input.at().isAfter(now) || input.at().isAfter(now.plus(Duration.ofDays(30)))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a pickup within the next 30 days");
        }
        try {
            ZoneId.of(input.zone());
        } catch (DateTimeException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a valid time zone");
        }
        if (swap.status == SCHEDULED) {
            swap.deadline = now.plus(AGREEMENT_WINDOW);
        }
        swap.status = AGREED;
        swap.pickupVersion++;
        swap.pickupProposedBy = member;
        swap.pickupPlace = input.place().strip();
        swap.pickupAt = input.at();
        swap.pickupZone = input.zone();
        return updated(swap, member, now);
    }

    ExchangeView approvePickup(UUID member, UUID id, PickupVersion input) {
        BookExchange swap = lockParticipantExchange(id, member);
        Instant now = Instant.now();
        requireAction(swap, member, now, "approvePickup");
        requirePickupVersion(swap, input.pickupVersion());
        swap.status = SCHEDULED;
        swap.deadline = swap.pickupAt.plus(CONFIRMATION_WINDOW);
        return updated(swap, member, now);
    }

    ExchangeView confirm(UUID member, UUID id, PickupVersion input) {
        BookExchange swap = lockParticipantExchange(id, member);
        Instant now = Instant.now();
        requirePickupVersion(swap, input.pickupVersion());
        boolean initiator = swap.initiatorId.equals(member);
        Instant alreadyConfirmed = initiator ? swap.initiatorConfirmedAt : swap.recipientConfirmedAt;
        if (alreadyConfirmed != null) {
            return view(swap, member, now);
        }
        requireAction(swap, member, now, "confirm");
        if (initiator) {
            swap.initiatorConfirmedAt = now;
        } else {
            swap.recipientConfirmedAt = now;
        }
        if (swap.initiatorConfirmedAt != null && swap.recipientConfirmedAt != null) {
            close(swap, COMPLETED, BookOffer.Status.EXCHANGED);
        }
        return updated(swap, member, now);
    }

    ExchangeView cancel(UUID member, UUID id) {
        BookExchange swap = lockParticipantExchange(id, member);
        Instant now = Instant.now();
        requireAction(swap, member, now, "cancel");
        close(swap, CANCELLED, BookOffer.Status.AVAILABLE);
        return updated(swap, member, now);
    }

    ExchangeView report(UUID member, UUID id, ProblemInput input) {
        BookExchange swap = lockParticipantExchange(id, member);
        Instant now = Instant.now();
        requireAction(swap, member, now, "report");
        if (input.problem() == BookExchange.Problem.CONFIRMATION_TIMEOUT
                || (input.problem() == BookExchange.Problem.NO_SHOW
                    && (swap.status != SCHEDULED || now.isBefore(swap.pickupAt)))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a problem that matches this pickup");
        }
        swap.problem = input.problem();
        swap.problemNotes = input.notes();
        swap.reportedBy = member;
        if (input.problem() == BookExchange.Problem.NO_SHOW && !swap.hasConfirmation()) {
            close(swap, CANCELLED, BookOffer.Status.AVAILABLE);
        } else {
            swap.status = DISPUTED;
            swap.deadline = null;
        }
        return updated(swap, member, now);
    }

    @Transactional(readOnly = true)
    List<ReportView> listReports() {
        return exchanges.findByStatusOrderByUpdatedAtDesc(DISPUTED).stream()
                .map(swap -> new ReportView(swap.id, findOffer(swap.offeredCopyId).title,
                        findOffer(swap.requestedCopyId).title, swap.problem, swap.problemNotes,
                        swap.hasConfirmation(), swap.updatedAt)).toList();
    }

    void resolve(UUID staffId, UUID id, Resolution input) {
        BookExchange swap = exchanges.lockById(id).orElseThrow(BookSharingService::missing);
        if (swap.status != DISPUTED) {
            throw conflict("This report has already been closed");
        }
        swap.decidedBy = staffId;
        swap.resolution = input.reason().strip();
        close(swap, STAFF_RESOLVED, input.exchanged() ? BookOffer.Status.EXCHANGED : BookOffer.Status.AVAILABLE);
        swap.updatedAt = Instant.now();
    }

    @Transactional(readOnly = true)
    List<UUID> dueIds() {
        return exchanges.findDue(Instant.now(), PageRequest.of(0, 100));
    }

    void expire(UUID id) {
        BookExchange swap = exchanges.lockById(id).orElseThrow(BookSharingService::missing);
        Instant now = Instant.now();
        if (!due(swap, now)) {
            return;
        }
        if (swap.status == SCHEDULED && swap.hasConfirmation()) {
            swap.status = DISPUTED;
            swap.problem = BookExchange.Problem.CONFIRMATION_TIMEOUT;
            swap.deadline = null;
        } else {
            close(swap, EXPIRED, BookOffer.Status.AVAILABLE);
        }
        swap.updatedAt = now;
    }

    UUID member(AuthenticatedUser actor) {
        if (!members.contains(actor.userId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Book Sharing is limited to the approved pilot group");
        }
        return actor.userId();
    }

    UUID staff(AuthenticatedUser actor) {
        if (actor.role() != UserRole.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Administrator access is required");
        }
        return actor.userId();
    }

    private ExchangeView updated(BookExchange swap, UUID member, Instant now) {
        swap.updatedAt = now;
        return view(swap, member, now);
    }

    private ExchangeView view(BookExchange swap, UUID member, Instant now) {
        boolean incoming = swap.recipientId.equals(member);
        BookOffer offered = findOffer(swap.offeredCopyId);
        BookOffer requested = findOffer(swap.requestedCopyId);
        PickupView pickup = swap.pickupProposedBy == null ? null : new PickupView(swap.pickupPlace, swap.pickupAt,
                swap.pickupZone, swap.pickupProposedBy.equals(member), swap.pickupVersion);
        String otherMember = users.findById(incoming ? swap.initiatorId : swap.recipientId)
                .map(AppUser::getFullName).orElse(null);
        return new ExchangeView(swap.id, offerView(offered, member), offerView(requested, member), swap.status,
                incoming, otherMember, swap.termsVersion, incoming ? swap.recipientAcceptedAt : swap.initiatorAcceptedAt,
                incoming ? swap.initiatorAcceptedAt : swap.recipientAcceptedAt, compare(offered, requested),
                pickup, swap.pickupVersion, incoming ? swap.recipientConfirmedAt : swap.initiatorConfirmedAt,
                incoming ? swap.initiatorConfirmedAt : swap.recipientConfirmedAt, swap.problem, swap.problemNotes,
                swap.resolution, swap.deadline, swap.updatedAt, actions(swap, member, now));
    }

    private static OfferView offerView(BookOffer offer, UUID member) {
        return new OfferView(offer.id, offer.ownerId.equals(member), offer.title, offer.author, offer.isbn,
                offer.edition, offer.grade, offer.damageNotes, offer.declaredValue, offer.pickupArea, offer.hasPhoto,
                offer.status);
    }

    static Comparison compare(BookOffer first, BookOffer second) {
        BigDecimal difference = first.declaredValue.subtract(second.declaredValue).abs();
        BigDecimal threshold = first.declaredValue.max(second.declaredValue)
                .multiply(BigDecimal.valueOf(VALUE_WARNING_PERCENT, 2));
        return new Comparison(difference, difference.compareTo(threshold) > 0,
                Math.abs(first.grade.ordinal() - second.grade.ordinal()) > 1, VALUE_WARNING_PERCENT, CURRENCY);
    }

    private static List<String> actions(BookExchange swap, UUID member, Instant now) {
        if (due(swap, now)) {
            return List.of();
        }
        List<String> actions = new ArrayList<>();
        switch (swap.status) {
            case PROPOSED -> {
                if ((swap.initiatorId.equals(member) ? swap.initiatorAcceptedAt : swap.recipientAcceptedAt) == null) {
                    actions.add("accept");
                }
                actions.addAll(List.of("counter", "cancel"));
            }
            case AGREED -> {
                actions.addAll(List.of("proposePickup", "cancel", "report"));
                if (swap.pickupProposedBy != null && !swap.pickupProposedBy.equals(member) && swap.pickupAt.isAfter(now)) {
                    actions.add("approvePickup");
                }
            }
            case SCHEDULED -> {
                actions.add("report");
                if (!swap.hasConfirmation()) {
                    actions.add("cancel");
                    if (now.isBefore(swap.pickupAt)) {
                        actions.add("proposePickup");
                    }
                }
                if (!now.isBefore(swap.pickupAt)
                        && (swap.initiatorId.equals(member) ? swap.initiatorConfirmedAt : swap.recipientConfirmedAt) == null) {
                    actions.add("confirm");
                }
            }
            default -> { }
        }
        return actions;
    }

    private void close(BookExchange swap, BookExchange.Status status, BookOffer.Status copyStatus) {
        if (swap.status != PROPOSED) {
            lockPair(swap.offeredCopyId, swap.requestedCopyId).forEach(offer -> offer.status = copyStatus);
        }
        swap.status = status;
        swap.deadline = null;
    }

    private static void requireTerms(BookExchange swap, int version, Instant now) {
        if (swap.status != PROPOSED || swap.termsVersion != version || due(swap, now)) {
            throw conflict("The proposal has changed. Refresh to review its current terms");
        }
    }

    private static void requirePickupVersion(BookExchange swap, int version) {
        if (swap.pickupVersion != version) {
            throw conflict("The pickup has changed. Refresh to review the current details");
        }
    }

    private static void requireAction(BookExchange swap, UUID member, Instant now, String action) {
        if (!actions(swap, member, now).contains(action)) {
            throw conflict("This action is no longer available. Refresh the exchange");
        }
    }

    private static boolean due(BookExchange swap, Instant now) {
        return swap.deadline != null && !now.isBefore(swap.deadline);
    }

    private static void requireParticipant(BookExchange swap, UUID member) {
        if (!swap.initiatorId.equals(member) && !swap.recipientId.equals(member)) {
            throw missing();
        }
    }

    private static void requireAvailable(BookOffer offer) {
        if (offer.status != BookOffer.Status.AVAILABLE) {
            throw conflict("One of the copies is no longer available");
        }
    }

    private List<BookOffer> lockPair(UUID first, UUID second) {
        if (first.equals(second)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose two different copies");
        }
        if (first.compareTo(second) < 0) {
            return List.of(lockOffer(first), lockOffer(second));
        }
        BookOffer lower = lockOffer(second);
        return List.of(lockOffer(first), lower);
    }

    private BookOffer lockOffer(UUID id) {
        return offers.lockById(id).orElseThrow(BookSharingService::missing);
    }

    private BookOffer findOffer(UUID id) {
        return offers.findById(id).orElseThrow(BookSharingService::missing);
    }

    private BookExchange findExchange(UUID id) {
        return exchanges.findById(id).orElseThrow(BookSharingService::missing);
    }

    private BookExchange lockParticipantExchange(UUID id, UUID member) {
        BookExchange swap = exchanges.lockById(id).orElseThrow(BookSharingService::missing);
        requireParticipant(swap, member);
        return swap;
    }

    private static ResponseStatusException missing() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Book sharing record was not found");
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}
