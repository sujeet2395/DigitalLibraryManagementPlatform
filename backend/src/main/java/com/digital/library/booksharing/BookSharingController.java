package com.digital.library.booksharing;

import static com.digital.library.booksharing.BookSharingContracts.*;

import com.digital.library.auth.AuthenticatedUser;
import jakarta.validation.Valid;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import javax.imageio.ImageIO;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/book-sharing")
class BookSharingController {
    private final BookSharingService sharing;

    BookSharingController(BookSharingService sharing) {
        this.sharing = sharing;
    }

    @GetMapping("/matching-rules")
    MatchingRules matchingRules(@AuthenticationPrincipal AuthenticatedUser actor) {
        return sharing.matchingRules(sharing.member(actor));
    }

    @GetMapping("/offers")
    List<OfferView> offers(@AuthenticationPrincipal AuthenticatedUser actor,
                           @RequestParam(defaultValue = "false") boolean mine) {
        return sharing.listOffers(sharing.member(actor), mine);
    }

    @GetMapping("/offers/{id}")
    OfferView offer(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id) {
        return sharing.getOffer(sharing.member(actor), id);
    }

    @PostMapping(value = "/offers", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    OfferView create(@AuthenticationPrincipal AuthenticatedUser actor, @Valid @RequestPart("offer") OfferInput offer,
                     @RequestPart(value = "photo", required = false) MultipartFile photo) {
        UUID member = sharing.member(actor);
        return sharing.createOffer(member, offer, normalizePhoto(photo));
    }

    @GetMapping("/offers/{id}/photo")
    ResponseEntity<byte[]> photo(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id,
                                 @RequestParam(required = false) UUID exchangeId) {
        return ResponseEntity.ok().contentType(MediaType.IMAGE_PNG).cacheControl(CacheControl.noStore())
                .body(sharing.photo(sharing.member(actor), id, exchangeId));
    }

    @PostMapping("/offers/{id}/withdraw")
    OfferView withdraw(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id) {
        return sharing.withdrawOffer(sharing.member(actor), id);
    }

    @GetMapping("/exchanges")
    List<ExchangeSummary> exchanges(@AuthenticationPrincipal AuthenticatedUser actor) {
        return sharing.listExchanges(sharing.member(actor));
    }

    @GetMapping("/exchanges/{id}")
    ExchangeView exchange(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id) {
        return sharing.getExchange(sharing.member(actor), id);
    }

    @PostMapping("/exchanges")
    @ResponseStatus(HttpStatus.CREATED)
    ExchangeView propose(@AuthenticationPrincipal AuthenticatedUser actor, @Valid @RequestBody Proposal input) {
        return sharing.propose(sharing.member(actor), input);
    }

    @PostMapping("/exchanges/{id}/counter")
    ExchangeView counter(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id,
                         @Valid @RequestBody Counter input) {
        return sharing.counter(sharing.member(actor), id, input);
    }

    @PostMapping("/exchanges/{id}/accept")
    ExchangeView accept(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id,
                        @Valid @RequestBody Terms input) {
        return sharing.accept(sharing.member(actor), id, input);
    }

    @PostMapping("/exchanges/{id}/pickup")
    ExchangeView proposePickup(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id,
                               @Valid @RequestBody PickupInput input) {
        return sharing.proposePickup(sharing.member(actor), id, input);
    }

    @PostMapping("/exchanges/{id}/approve-pickup")
    ExchangeView approvePickup(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id,
                               @Valid @RequestBody PickupVersion input) {
        return sharing.approvePickup(sharing.member(actor), id, input);
    }

    @PostMapping("/exchanges/{id}/confirm")
    ExchangeView confirm(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id,
                         @Valid @RequestBody PickupVersion input) {
        return sharing.confirm(sharing.member(actor), id, input);
    }

    @PostMapping("/exchanges/{id}/cancel")
    ExchangeView cancel(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id) {
        return sharing.cancel(sharing.member(actor), id);
    }

    @PostMapping("/exchanges/{id}/report")
    ExchangeView report(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id,
                        @Valid @RequestBody ProblemInput input) {
        return sharing.report(sharing.member(actor), id, input);
    }

    @GetMapping("/reports")
    List<ReportView> reports(@AuthenticationPrincipal AuthenticatedUser actor) {
        sharing.staff(actor);
        return sharing.listReports();
    }

    @PostMapping("/reports/{id}/resolve")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void resolve(@AuthenticationPrincipal AuthenticatedUser actor, @PathVariable UUID id,
                 @Valid @RequestBody Resolution input) {
        sharing.resolve(sharing.staff(actor), id, input);
    }

    private static byte[] normalizePhoto(MultipartFile photo) {
        if (photo == null) {
            return null;
        }
        if (photo.isEmpty() || photo.getSize() > 1_000_000) {
            throw invalidPhoto();
        }
        // Decode the actual format, bound the image before decoding, and discard image metadata.
        try (var input = new javax.imageio.stream.MemoryCacheImageInputStream(photo.getInputStream());
             var output = new ByteArrayOutputStream()) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                throw invalidPhoto();
            }
            var reader = readers.next();
            try {
                reader.setInput(input, true, true);
                if (!Set.of("png", "jpeg").contains(reader.getFormatName().toLowerCase(java.util.Locale.ROOT))
                        || reader.getWidth(0) > 1600 || reader.getHeight(0) > 1600) {
                    throw invalidPhoto();
                }
                ImageIO.write(reader.read(0), "png", output);
                return output.toByteArray();
            } finally {
                reader.dispose();
            }
        } catch (IOException e) {
            throw invalidPhoto();
        }
    }

    private static ResponseStatusException invalidPhoto() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Choose a JPEG or PNG photo up to 1 MB and 1600 pixels on each side");
    }
}
