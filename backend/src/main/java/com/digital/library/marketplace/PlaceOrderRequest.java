package com.digital.library.marketplace;

import java.util.UUID;

import jakarta.validation.constraints.NotNull;

public record PlaceOrderRequest(
        @NotNull UUID buyerId,
        @NotNull UUID listingId
) {
}

