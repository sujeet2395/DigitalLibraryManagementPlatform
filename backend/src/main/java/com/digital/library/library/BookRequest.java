package com.digital.library.library;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record BookRequest(
        @NotBlank String title,
        @NotBlank String author,
        @NotBlank String category,
        @NotBlank String description,
        @NotNull @Min(0) Integer inventoryCount,
        String coverImageUrl,
        @NotNull Boolean digitalAvailable
) {
}

