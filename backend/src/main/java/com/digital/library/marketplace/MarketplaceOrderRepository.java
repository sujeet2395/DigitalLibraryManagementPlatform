package com.digital.library.marketplace;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MarketplaceOrderRepository extends JpaRepository<MarketplaceOrder, UUID> {
    List<MarketplaceOrder> findByBuyerId(UUID buyerId);
    List<MarketplaceOrder> findByBuyerIdOrderByCreatedAtDesc(UUID buyerId);
    boolean existsByBuyerIdAndListingIdAndStatusIgnoreCase(UUID buyerId, UUID listingId, String status);
}

