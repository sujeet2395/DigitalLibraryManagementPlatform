package com.digital.library.marketplace;

import java.util.UUID;
import java.util.Optional;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MarketplaceListingRepository extends JpaRepository<MarketplaceListing, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select marketplaceListing from MarketplaceListing marketplaceListing where marketplaceListing.id = :listingId")
    Optional<MarketplaceListing> findByIdForUpdate(@Param("listingId") UUID listingId);
}

