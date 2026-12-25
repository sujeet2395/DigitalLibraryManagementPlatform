package com.digital.library.booksharing;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

final class BookSharingContracts {
    static final String CURRENCY = "USD";
    static final int VALUE_WARNING_PERCENT = 20;

    record OfferInput(
            @NotBlank @Size(max = 160) String title,
            @NotBlank @Size(max = 120) String author,
            @Size(max = 20) String isbn,
            @Size(max = 80) String edition,
            @NotNull BookOffer.Grade grade,
            @NotNull @Size(max = 1000) String damageNotes,
            @NotNull @DecimalMin("0.00") @Digits(integer = 8, fraction = 2) BigDecimal declaredValue,
            @NotBlank @Size(max = 80) String pickupArea
    ) {}

    record Proposal(@NotNull UUID offeredCopyId, @NotNull UUID requestedCopyId) {}
    record Counter(@Min(1) int termsVersion, @NotNull UUID replacementCopyId) {}
    record Terms(@Min(1) int termsVersion) {}
    record PickupInput(
            @Min(0) int pickupVersion,
            @NotBlank @Size(max = 180) String place,
            @NotNull Instant at,
            @NotBlank @Size(max = 80) String zone
    ) {}
    record PickupVersion(@Min(1) int pickupVersion) {}
    record ProblemInput(@NotNull BookExchange.Problem problem, @Size(max = 1000) String notes) {}
    record Resolution(@NotNull Boolean exchanged, @NotBlank @Size(max = 1000) String reason) {}

    record OfferView(UUID id, boolean mine, String title, String author, String isbn, String edition,
                     BookOffer.Grade grade, String damageNotes, BigDecimal declaredValue, String pickupArea,
                     boolean hasPhoto, BookOffer.Status status) {}
    record Comparison(BigDecimal difference, boolean valueWarning, boolean gradeWarning,
                      int valueWarningPercent, String currency) {}
    record MatchingRules(boolean enabled, int valueWarningPercent, int maximumGradeDistance) {}

    static Comparison compareCopies(BigDecimal firstValue, BigDecimal secondValue,
                                    BookOffer.Grade firstGrade, BookOffer.Grade secondGrade,
                                    int valueWarningPercent, int maximumGradeDistance) {
        BigDecimal difference = firstValue.subtract(secondValue).abs();
        BigDecimal threshold = firstValue.max(secondValue)
                .multiply(BigDecimal.valueOf(valueWarningPercent, 2));
        return new Comparison(difference, difference.compareTo(threshold) > 0,
                Math.abs(firstGrade.ordinal() - secondGrade.ordinal()) > maximumGradeDistance,
                valueWarningPercent, CURRENCY);
    }
    record PickupView(String place, Instant at, String zone, boolean proposedByMe, int version) {}
    record ExchangeSummary(UUID id, String offeredTitle, String requestedTitle, BookExchange.Status status,
                           boolean incoming, Instant updatedAt) {}
    record ExchangeView(UUID id, OfferView offeredCopy, OfferView requestedCopy, BookExchange.Status status,
                        boolean incoming, String otherMemberName, int termsVersion, Instant myAcceptedAt, Instant otherAcceptedAt,
                        Comparison comparison, PickupView pickup, int pickupVersion, Instant myConfirmedAt,
                        Instant otherConfirmedAt, BookExchange.Problem problem, String problemNotes,
                        String resolution, Instant deadline, Instant updatedAt, List<String> actions) {}
    record ReportView(UUID id, String offeredTitle, String requestedTitle, BookExchange.Problem problem,
                      String notes, boolean hasConfirmation, Instant updatedAt) {}
}
