package com.digital.library.marketplace;

import java.math.BigDecimal;
import java.util.UUID;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record MarketplaceListingRequest(
        @NotNull UUID sellerId,
        @NotBlank String title,
        @NotBlank String description,
        @NotNull BigDecimal price,
        String imageUrl,
        String resourceType,
        Boolean institutionalAccessOnly,
        String status
) {
}

