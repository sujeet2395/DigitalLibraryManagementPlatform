package com.digital.library.marketplace;

import java.util.List;
import java.util.Collection;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ListingReviewRepository extends JpaRepository<ListingReview, UUID> {
    List<ListingReview> findByListingId(UUID listingId);
    List<ListingReview> findByListingIdOrderByCreatedAtDesc(UUID listingId);
    List<ListingReview> findByListingIdInAndReviewerId(Collection<UUID> listingIds, UUID reviewerId);
    boolean existsByListingIdAndReviewerId(UUID listingId, UUID reviewerId);
}

