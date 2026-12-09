package com.digital.library.marketplace;

import java.time.OffsetDateTime;
import java.util.UUID;

public record ListingReviewView(
        UUID id,
        Integer rating,
        String comment,
        OffsetDateTime createdAt
) {
    public static ListingReviewView from(ListingReview review) {
        return new ListingReviewView(review.getId(), review.getRating(), review.getComment(), review.getCreatedAt());
    }
}
