package com.digital.library.marketplace;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ListingReviewRepository extends JpaRepository<ListingReview, UUID> {
    List<ListingReview> findByListingId(UUID listingId);
}

