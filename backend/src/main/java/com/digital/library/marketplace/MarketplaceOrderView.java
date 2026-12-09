package com.digital.library.marketplace;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record MarketplaceOrderView(
        UUID id,
        UUID listingId,
        BigDecimal amount,
        String status,
        OffsetDateTime createdAt,
        String listingTitle,
        String resourceType,
        String imageUrl,
        boolean reviewed,
        Double averageRating
) {
}
