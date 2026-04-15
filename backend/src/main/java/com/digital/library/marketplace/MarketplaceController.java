package com.digital.library.marketplace;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.digital.library.common.ApiResponse;
import com.digital.library.common.PlatformEventPublisher;
import jakarta.validation.Valid;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/marketplace")
public class MarketplaceController {

    private final MarketplaceListingRepository listingRepository;
    private final MarketplaceOrderRepository orderRepository;
    private final ListingReviewRepository reviewRepository;
    private final PlatformEventPublisher eventPublisher;

    public MarketplaceController(
            MarketplaceListingRepository listingRepository,
            MarketplaceOrderRepository orderRepository,
            ListingReviewRepository reviewRepository,
            PlatformEventPublisher eventPublisher
    ) {
        this.listingRepository = listingRepository;
        this.orderRepository = orderRepository;
        this.reviewRepository = reviewRepository;
        this.eventPublisher = eventPublisher;
    }

    @PostMapping("/listings")
    @ResponseStatus(HttpStatus.CREATED)
    @CacheEvict(value = "listings", allEntries = true)
    public ApiResponse createListing(@Valid @RequestBody MarketplaceListingRequest request) {
        MarketplaceListing listing = new MarketplaceListing();
        listing.setSellerId(request.sellerId());
        listing.setTitle(request.title());
        listing.setDescription(request.description());
        listing.setPrice(request.price());
        listing.setImageUrl(request.imageUrl());

        MarketplaceListing saved = listingRepository.save(listing);
        eventPublisher.publish(
                "SERVICE_CREATED",
                "LISTING",
                saved.getId().toString(),
                saved.getSellerId().toString(),
                "{\"title\":\"" + saved.getTitle() + "\"}"
        );

        return ApiResponse.ok("Marketplace listing created", Map.of("listingId", saved.getId()));
    }

    @GetMapping("/listings")
    @Cacheable("listings")
    public List<MarketplaceListing> listListings() {
        return listingRepository.findAll();
    }

    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse placeOrder(@Valid @RequestBody PlaceOrderRequest request) {
        MarketplaceListing listing = listingRepository.findById(request.listingId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Listing not found"));

        MarketplaceOrder order = new MarketplaceOrder();
        order.setBuyerId(request.buyerId());
        order.setListingId(request.listingId());
        order.setAmount(listing.getPrice());
        order.setStatus("PAID");
        MarketplaceOrder saved = orderRepository.save(order);

        eventPublisher.publish(
                "ORDER_PLACED",
                "ORDER",
                saved.getId().toString(),
                request.buyerId().toString(),
                "{\"listingId\":\"" + request.listingId() + "\",\"amount\":" + saved.getAmount() + "}"
        );

        return ApiResponse.ok("Order placed", Map.of("orderId", saved.getId(), "amount", saved.getAmount()));
    }

    @PostMapping("/listings/{listingId}/reviews")
    @ResponseStatus(HttpStatus.CREATED)
    @CacheEvict(value = "listings", allEntries = true)
    public ApiResponse reviewListing(@PathVariable UUID listingId, @Valid @RequestBody ListingReviewRequest request) {
        MarketplaceListing listing = listingRepository.findById(listingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Listing not found"));

        ListingReview review = new ListingReview();
        review.setListingId(listingId);
        review.setReviewerId(request.reviewerId());
        review.setRating(request.rating());
        review.setComment(request.comment());
        reviewRepository.save(review);

        List<ListingReview> reviews = reviewRepository.findByListingId(listingId);
        double average = reviews.stream().mapToInt(ListingReview::getRating).average().orElse(0.0);
        listing.setAverageRating(average);
        listingRepository.save(listing);

        eventPublisher.publish(
                "LISTING_REVIEWED",
                "LISTING",
                listingId.toString(),
                request.reviewerId().toString(),
                "{\"rating\":" + request.rating() + "}"
        );

        return ApiResponse.ok("Review added", Map.of("averageRating", average, "reviews", reviews.size()));
    }

    @GetMapping("/orders/user/{userId}")
    public List<MarketplaceOrder> userOrders(@PathVariable UUID userId) {
        return orderRepository.findByBuyerId(userId);
    }
}

