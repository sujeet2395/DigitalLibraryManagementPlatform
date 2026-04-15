package com.digital.library.library;

import java.util.UUID;

import jakarta.validation.constraints.NotNull;

public record BorrowRequest(
        @NotNull UUID userId,
        @NotNull UUID bookId,
        boolean reservationOnly
) {
}

