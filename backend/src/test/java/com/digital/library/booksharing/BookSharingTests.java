package com.digital.library.booksharing;

import static com.digital.library.booksharing.BookSharingContracts.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.digital.library.auth.AppUser;
import com.digital.library.auth.AuthTokenService;
import com.digital.library.auth.AuthenticatedUser;
import com.digital.library.auth.UserRole;
import com.digital.library.common.PlatformEventPublisher;
import com.digital.library.library.Book;
import com.digital.library.library.BookRepository;
import com.digital.library.library.BorrowRequest;
import com.digital.library.library.LibraryController;
import com.digital.library.marketplace.MarketplaceController;
import com.digital.library.marketplace.MarketplaceListing;
import com.digital.library.marketplace.MarketplaceListingRepository;
import com.digital.library.marketplace.PlaceOrderRequest;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.web.FilterChainProxy;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.AopTestUtils;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest(properties = {"spring.kafka.listener.auto-startup=false", "spring.jpa.show-sql=false"})
class BookSharingTests {
    private static final UUID ALICE = UUID.randomUUID();
    private static final UUID BOB = UUID.randomUUID();
    private static final UUID CASEY = UUID.randomUUID();
    private static final UUID STAFF = UUID.randomUUID();

    @DynamicPropertySource
    static void pilotMembers(DynamicPropertyRegistry properties) {
        properties.add("BOOK_SHARING_MEMBER_IDS", () -> ALICE + "," + BOB + "," + CASEY);
    }

    @Autowired BookSharingService sharing;
    @Autowired BookExchangeRepository exchanges;
    @Autowired BookOfferRepository offers;
    @Autowired OfferPhotoRepository photos;
    @Autowired BookSharingPolicyService policies;
    @Autowired AuthTokenService tokens;
    @Autowired WebApplicationContext context;
    @Autowired FilterChainProxy security;
    @Autowired ObjectMapper json;
    @Autowired LibraryController library;
    @Autowired BookRepository books;
    @Autowired MarketplaceController marketplace;
    @Autowired MarketplaceListingRepository listings;
    @MockitoBean PlatformEventPublisher eventPublisher;

    private final List<UUID> offerIds = new ArrayList<>();
    private final List<UUID> exchangeIds = new ArrayList<>();
    private boolean originalPolicyEnabled;
    private int originalValueWarningPercent;
    private int originalMaximumGradeDistance;
    private List<UUID> originalMemberIds;

    @BeforeEach
    void preparePilotPolicy() {
        BookSharingPolicy original = policies.current();
        originalPolicyEnabled = original.enabled;
        originalValueWarningPercent = original.valueWarningPercent;
        originalMaximumGradeDistance = original.maximumGradeDistance;
        originalMemberIds = List.copyOf(original.memberIds);
        policies.update(true, 20, 1, List.of(ALICE, BOB, CASEY));
    }

    @AfterEach
    void removeFixtures() {
        exchanges.deleteAllById(exchangeIds);
        photos.deleteAllById(offerIds);
        offers.deleteAllById(offerIds);
        policies.update(originalPolicyEnabled, originalValueWarningPercent, originalMaximumGradeDistance,
                originalMemberIds);
    }

    @Test
    void bothMembersMustAcceptAndConfirmTheSameHandoff() {
        OfferView own = offer(ALICE, "Algorithms", "20.00", BookOffer.Grade.GOOD, new byte[] {1, 2, 3});
        OfferView other = offer(BOB, "Design", "16.00", BookOffer.Grade.VERY_GOOD, null);
        OfferView counter = offer(BOB, "Architecture", "25.01", BookOffer.Grade.LIKE_NEW, null);
        ExchangeView start = proposal(ALICE, own, other);
        assertFalse(start.comparison().valueWarning());
        assertArrayEquals(new byte[] {1, 2, 3}, sharing.photo(BOB, own.id(), null));
        assertForbidden(() -> sharing.member(new AuthenticatedUser(UUID.randomUUID(), "outsider@example.test", UserRole.INSTITUTION)));
        assertForbidden(() -> sharing.staff(new AuthenticatedUser(BOB, "member@example.test", UserRole.STUDENT)));
        assertNotFound(() -> sharing.getExchange(CASEY, start.id()));

        ExchangeView revised = sharing.counter(BOB, start.id(), new Counter(1, counter.id()));
        assertNull(revised.otherAcceptedAt());
        assertTrue(revised.comparison().valueWarning());
        assertTrue(revised.comparison().gradeWarning());
        assertConflict(() -> sharing.accept(ALICE, start.id(), new Terms(1)));
        ExchangeView agreed = sharing.accept(ALICE, start.id(), new Terms(2));
        assertEquals(BookExchange.Status.AGREED, agreed.status());
        assertEquals(BookOffer.Status.HELD, agreed.offeredCopy().status());
        assertNotFound(() -> sharing.photo(CASEY, own.id(), start.id()));
        assertNotFound(() -> sharing.photo(BOB, own.id(), null));
        assertArrayEquals(new byte[] {1, 2, 3}, sharing.photo(BOB, own.id(), start.id()));

        Instant time = Instant.now().plus(1, ChronoUnit.HOURS);
        sharing.proposePickup(ALICE, start.id(), new PickupInput(0, "Library lobby", time, "UTC"));
        sharing.proposePickup(BOB, start.id(), new PickupInput(1, "Library steps", time, "UTC"));
        assertConflict(() -> sharing.approvePickup(ALICE, start.id(), new PickupVersion(1)));
        assertConflict(() -> sharing.approvePickup(BOB, start.id(), new PickupVersion(2)));
        assertEquals(BookExchange.Status.SCHEDULED, sharing.approvePickup(ALICE, start.id(), new PickupVersion(2)).status());
        assertConflict(() -> sharing.confirm(BOB, start.id(), new PickupVersion(2)));
        advanceToPickup(start.id());
        ExchangeView first = sharing.confirm(BOB, start.id(), new PickupVersion(2));
        assertEquals(BookExchange.Status.SCHEDULED, first.status());
        assertNull(first.otherConfirmedAt());
        Instant repeated = sharing.confirm(BOB, start.id(), new PickupVersion(2)).myConfirmedAt();
        assertTrue(java.time.Duration.between(first.myConfirmedAt(), repeated).abs().toNanos() < 1_000);
        assertConflict(() -> sharing.cancel(ALICE, start.id()));
        ExchangeView complete = sharing.confirm(ALICE, start.id(), new PickupVersion(2));
        assertEquals(BookExchange.Status.COMPLETED, complete.status());
        assertEquals(BookOffer.Status.EXCHANGED, complete.requestedCopy().status());
        assertEquals(BookExchange.Status.COMPLETED, sharing.confirm(ALICE, start.id(), new PickupVersion(2)).status());
    }

    @Test
    void onlyOneCompetingProposalCanReserveTheSameCopy() throws Exception {
        OfferView shared = offer(BOB, "Distributed Systems", "15.00", BookOffer.Grade.GOOD, null);
        ExchangeView one = proposal(ALICE, offer(ALICE, "Algorithms", "15.00", BookOffer.Grade.GOOD, null), shared);
        ExchangeView two = proposal(CASEY, offer(CASEY, "Databases", "15.00", BookOffer.Grade.GOOD, null), shared);
        var gate = new CountDownLatch(1);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var first = executor.submit(() -> tryAccept(gate, one.id()));
            var second = executor.submit(() -> tryAccept(gate, two.id()));
            gate.countDown();
            assertEquals(1, (first.get(10, TimeUnit.SECONDS) ? 1 : 0) + (second.get(10, TimeUnit.SECONDS) ? 1 : 0));
        }
        assertEquals(BookOffer.Status.HELD, sharing.getOffer(BOB, shared.id()).status());
    }

    @Test
    void timeoutsReleaseUnconfirmedHoldsAndEscalateLoneConfirmations() {
        OfferView own = offer(ALICE, "Proofs", "10.00", BookOffer.Grade.GOOD, null);
        OfferView other = offer(BOB, "Geometry", "10.00", BookOffer.Grade.GOOD, null);
        ExchangeView first = proposal(ALICE, own, other);
        sharing.accept(BOB, first.id(), new Terms(1));
        expireNow(first.id());
        assertEquals(BookExchange.Status.EXPIRED, sharing.getExchange(ALICE, first.id()).status());
        assertEquals(BookOffer.Status.AVAILABLE, sharing.getOffer(BOB, other.id()).status());

        UUID second = schedule(own, other);
        sharing.confirm(BOB, second, new PickupVersion(1));
        expireNow(second);
        ExchangeView disputed = sharing.getExchange(ALICE, second);
        assertEquals(BookExchange.Status.DISPUTED, disputed.status());
        assertEquals(BookExchange.Problem.CONFIRMATION_TIMEOUT, disputed.problem());
        assertEquals(BookOffer.Status.HELD, disputed.offeredCopy().status());
        assertTrue(sharing.listReports().stream().anyMatch(report -> report.id().equals(second)));
        sharing.resolve(STAFF, second, new Resolution(false, "Staff verified that the swap did not occur."));
        assertEquals(BookExchange.Status.STAFF_RESOLVED, sharing.getExchange(ALICE, second).status());
        assertEquals(BookOffer.Status.AVAILABLE, sharing.getOffer(BOB, other.id()).status());
    }

    @Test
    void aNoShowReleasesCopiesButAConditionMismatchRequiresReview() {
        OfferView own = offer(ALICE, "History", "10.00", BookOffer.Grade.GOOD, null);
        OfferView other = offer(BOB, "Philosophy", "10.00", BookOffer.Grade.GOOD, null);
        UUID first = schedule(own, other);
        assertEquals(BookExchange.Status.CANCELLED, sharing.report(ALICE, first,
                new ProblemInput(BookExchange.Problem.NO_SHOW, "No one arrived.")).status());
        assertEquals(BookOffer.Status.AVAILABLE, sharing.getOffer(BOB, other.id()).status());

        UUID second = schedule(own, other);
        assertEquals(BookExchange.Status.DISPUTED, sharing.report(ALICE, second,
                new ProblemInput(BookExchange.Problem.CONDITION_MISMATCH, "A page was torn.")).status());
        assertConflict(() -> sharing.confirm(BOB, second, new PickupVersion(1)));
        sharing.resolve(STAFF, second, new Resolution(true, "Both members verified receipt to staff."));
        assertEquals(BookOffer.Status.EXCHANGED, sharing.getOffer(BOB, other.id()).status());
    }

    @Test
    void persistedMatchingThresholdsChangeExchangeWarnings() {
        BookSharingPolicy before = policies.current();
        boolean enabled = before.enabled;
        int valuePercent = before.valueWarningPercent;
        int gradeDistance = before.maximumGradeDistance;
        List<UUID> memberIds = List.copyOf(before.memberIds);
        try {
            policies.update(true, 5, 0, List.of(ALICE, BOB, CASEY));
            policies.initialize();
            assertEquals(3, policies.memberIds().size());
            assertTrue(policies.memberIds().containsAll(List.of(ALICE, BOB, CASEY)));
            assertEquals(5, policies.current().valueWarningPercent);
            OfferView own = offer(ALICE, "Algorithms", "20.00", BookOffer.Grade.GOOD, null);
            OfferView other = offer(BOB, "Design", "18.00", BookOffer.Grade.VERY_GOOD, null);
            ExchangeView proposal = proposal(ALICE, own, other);

            assertEquals(5, proposal.comparison().valueWarningPercent());
            assertTrue(proposal.comparison().valueWarning());
            assertTrue(proposal.comparison().gradeWarning());
            assertEquals(5, sharing.matchingRules(ALICE).valueWarningPercent());
            assertEquals(0, sharing.matchingRules(ALICE).maximumGradeDistance());
        } finally {
            policies.update(enabled, valuePercent, gradeDistance, memberIds);
        }
    }

    @Test
    void adminSettingsAreRestrictedValidatedAndPersisted() throws Exception {
        var mvc = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
        String path = "/api/book-sharing/admin/settings";
        BookSharingPolicy before = policies.current();
        boolean enabled = before.enabled;
        int valuePercent = before.valueWarningPercent;
        int gradeDistance = before.maximumGradeDistance;
        List<UUID> memberIds = List.copyOf(before.memberIds);
        try {
            mvc.perform(get(path).header("Authorization", token(STAFF)))
                    .andExpect(status().isForbidden());
            mvc.perform(get(path).header("Authorization", token(STAFF, UserRole.ADMIN)))
                    .andExpect(status().isOk());
            mvc.perform(put(path).header("Authorization", token(STAFF, UserRole.ADMIN))
                            .contentType("application/json")
                            .content("{\"enabled\":false,\"valueWarningPercent\":101,\"maximumGradeDistance\":1,\"memberIds\":[]}"))
                    .andExpect(status().isBadRequest());
            mvc.perform(put(path).header("Authorization", token(STAFF, UserRole.ADMIN))
                            .contentType("application/json")
                            .content("{\"enabled\":false,\"valueWarningPercent\":5,\"maximumGradeDistance\":0,\"memberIds\":[]}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.enabled").value(false))
                    .andExpect(jsonPath("$.valueWarningPercent").value(5))
                    .andExpect(jsonPath("$.maximumGradeDistance").value(0));
            mvc.perform(get(path).header("Authorization", token(STAFF, UserRole.ADMIN)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.enabled").value(false))
                    .andExpect(jsonPath("$.members").isEmpty());
        } finally {
            policies.update(enabled, valuePercent, gradeDistance, memberIds);
        }
    }

    @Test
    void httpUsesSessionIdentityAndProtectsPersistentPhotos() throws Exception {
        var mvc = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
        String path = "/api/book-sharing/offers";
        mvc.perform(get(path)).andExpect(status().isUnauthorized());
        mvc.perform(get(path).header("Authorization", token(UUID.randomUUID())))
                .andExpect(status().isForbidden());

        var metadata = new MockMultipartFile("offer", "offer.json", "application/json",
                json.writeValueAsBytes(new OfferInput("Physical copy", "A. Reader", null, null,
                        BookOffer.Grade.GOOD, "", new BigDecimal("4.50"), "North Campus")));
        var image = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(2, 2, BufferedImage.TYPE_INT_RGB), "png", image);
        var photo = new MockMultipartFile("photo", "copy.png", "image/png", image.toByteArray());
        var response = mvc.perform(multipart(path).file(metadata).file(photo).header("Authorization", token(ALICE)))
                .andExpect(status().isCreated()).andReturn().getResponse();
        UUID id = UUID.fromString(json.readTree(response.getContentAsString()).get("id").asText());
        offerIds.add(id);
        assertTrue(json.readTree(response.getContentAsString()).get("mine").asBoolean());
        String photoPath = path + "/" + id + "/photo";
        mvc.perform(get(photoPath)).andExpect(status().isUnauthorized());
        mvc.perform(get(photoPath).header("Authorization", token(BOB)))
                .andExpect(status().isOk()).andExpect(content().contentType("image/png"));
        mvc.perform(post(path + "/" + id + "/withdraw").header("Authorization", token(BOB)))
                .andExpect(status().isNotFound());
        mvc.perform(post(path + "/" + id + "/withdraw").header("Authorization", token(ALICE)))
                .andExpect(status().isOk());
        mvc.perform(get(photoPath).header("Authorization", token(BOB)))
                .andExpect(status().isNotFound());
    }

    @Test
    @Transactional
    void institutionalBorrowAndReturnAndMarketplaceCheckoutKeepExistingContracts() {
        // Exercise the existing controllers and database without clearing the shared Redis cache.
        LibraryController libraryApi = AopTestUtils.getTargetObject(library);
        Book book = new Book();
        book.setTitle("Institutional test copy");
        book.setAuthor("A. Reader");
        book.setCategory("Testing");
        book.setDescription("Borrow and return regression fixture");
        book.setInventoryCount(1);
        book.setDigitalAvailable(false);
        book = books.save(book);
        var borrow = libraryApi.borrow(new BorrowRequest(ALICE, book.getId(), false));
        assertEquals("BORROWED", borrow.data().get("status"));
        assertEquals(0, books.findById(book.getId()).orElseThrow().getInventoryCount());
        assertEquals("SUCCESS", libraryApi.returnBook((UUID) borrow.data().get("recordId")).status());
        assertEquals(1, books.findById(book.getId()).orElseThrow().getInventoryCount());

        MarketplaceListing listing = new MarketplaceListing();
        listing.setTitle("Marketplace test resource");
        listing.setDescription("Checkout regression fixture");
        listing.setSellerId(BOB);
        listing.setPrice(new BigDecimal("5.00"));
        listing = listings.save(listing);
        var order = marketplace.placeOrder(new AuthenticatedUser(ALICE, "member@example.test", UserRole.STUDENT),
                new PlaceOrderRequest(ALICE, listing.getId()));
        assertEquals("CONFIRMED", order.data().get("orderStatus"));
    }

    private String token(UUID id) {
        return token(id, UserRole.STUDENT);
    }

    private String token(UUID id, UserRole role) {
        var user = new AppUser() {
            @Override
            public UUID getId() {
                return id;
            }
        };
        user.setEmail("fixture@example.test");
        user.setRole(role);
        return "Bearer " + tokens.generateToken(user);
    }

    private UUID schedule(OfferView own, OfferView other) {
        UUID id = proposal(ALICE, own, other).id();
        sharing.accept(BOB, id, new Terms(1));
        sharing.proposePickup(ALICE, id, new PickupInput(0, "Library lobby", Instant.now().plusSeconds(3600), "UTC"));
        sharing.approvePickup(BOB, id, new PickupVersion(1));
        advanceToPickup(id);
        return id;
    }

    private void advanceToPickup(UUID id) {
        BookExchange swap = exchanges.findById(id).orElseThrow();
        swap.pickupAt = Instant.now().minusSeconds(60);
        exchanges.saveAndFlush(swap);
    }

    private void expireNow(UUID id) {
        BookExchange swap = exchanges.findById(id).orElseThrow();
        swap.deadline = Instant.now().minusSeconds(1);
        exchanges.saveAndFlush(swap);
        sharing.expire(id);
    }

    private boolean tryAccept(CountDownLatch gate, UUID id) throws InterruptedException {
        gate.await();
        try {
            return sharing.accept(BOB, id, new Terms(1)).status() == BookExchange.Status.AGREED;
        } catch (ResponseStatusException exception) {
            assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
            return false;
        }
    }

    private OfferView offer(UUID member, String title, String value, BookOffer.Grade grade, byte[] photo) {
        OfferView copy = sharing.createOffer(member, new OfferInput(title, "A. Reader", null, null, grade,
                "", new BigDecimal(value), "North Campus"), photo);
        offerIds.add(copy.id());
        return copy;
    }

    private ExchangeView proposal(UUID member, OfferView offered, OfferView requested) {
        ExchangeView swap = sharing.propose(member, new Proposal(offered.id(), requested.id()));
        exchangeIds.add(swap.id());
        return swap;
    }

    private static void assertConflict(Runnable action) {
        assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class, action::run).getStatusCode());
    }

    private static void assertNotFound(Runnable action) {
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ResponseStatusException.class, action::run).getStatusCode());
    }

    private static void assertForbidden(Runnable action) {
        assertEquals(HttpStatus.FORBIDDEN, assertThrows(ResponseStatusException.class, action::run).getStatusCode());
    }
}
