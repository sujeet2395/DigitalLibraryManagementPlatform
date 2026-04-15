package com.digital.library.marketplace;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MarketplaceListingRepository extends JpaRepository<MarketplaceListing, UUID> {
}

