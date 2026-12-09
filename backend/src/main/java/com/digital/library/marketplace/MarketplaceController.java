package com.digital.library.marketplace;

import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import com.digital.library.auth.AuthenticatedUser;
import org.springframework.transaction.annotation.Transactional;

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
    public ApiResponse createListing(
            @AuthenticationPrincipal AuthenticatedUser authenticatedUser,
            @Valid @RequestBody MarketplaceListingRequest request
    ) {
        if (!authenticatedUser.userId().equals(request.sellerId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "A listing can only be created for the signed-in seller.");
        }
        MarketplaceListing listing = new MarketplaceListing();
        listing.setSellerId(authenticatedUser.userId());
        listing.setTitle(request.title());
        listing.setDescription(request.description());
        listing.setPrice(request.price());
        listing.setImageUrl(request.imageUrl());
        listing.setResourceType(request.resourceType() == null || request.resourceType().isBlank() ? "E-book" : request.resourceType());
        listing.setInstitutionalAccessOnly(Boolean.TRUE.equals(request.institutionalAccessOnly()));
        listing.setStatus("DRAFT".equalsIgnoreCase(request.status()) ? "DRAFT" : "PUBLISHED");

        MarketplaceListing saved = listingRepository.save(listing);
        if ("PUBLISHED".equals(saved.getStatus())) {
            eventPublisher.publish(
                    "SERVICE_CREATED",
                    "LISTING",
                    saved.getId().toString(),
                    saved.getSellerId().toString(),
                    "{\"title\":\"" + saved.getTitle() + "\"}"
            );
        }

        return ApiResponse.ok("Marketplace listing created", Map.of("listingId", saved.getId()));
    }

    @GetMapping("/listings")
    @Cacheable("listings")
    public List<MarketplaceListing> listListings(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String resourceType,
            @RequestParam(required = false) Boolean institutionalAccessOnly
    ) {
        return listingRepository.findAll().stream()
                .filter(listing -> "PUBLISHED".equalsIgnoreCase(listing.getStatus()))
                .filter(listing -> q == null || q.isBlank()
                        || listing.getTitle().toLowerCase().contains(q.toLowerCase())
                        || listing.getDescription().toLowerCase().contains(q.toLowerCase()))
                .filter(listing -> resourceType == null || resourceType.isBlank()
                        || resourceType.equalsIgnoreCase(listing.getResourceType()))
                .filter(listing -> institutionalAccessOnly == null
                        || institutionalAccessOnly.equals(listing.getInstitutionalAccessOnly()))
                .toList();
    }

    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse placeOrder(
            @AuthenticationPrincipal AuthenticatedUser authenticatedUser,
            @Valid @RequestBody PlaceOrderRequest request
    ) {
        if (!authenticatedUser.userId().equals(request.buyerId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "An order can only be placed for the signed-in user.");
        }
        MarketplaceListing listing = listingRepository.findById(request.listingId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Listing not found"));
        if (!"PUBLISHED".equalsIgnoreCase(listing.getStatus())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Listing not found");
        }
        if (authenticatedUser.userId().equals(listing.getSellerId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot order your own listing.");
        }

        MarketplaceOrder order = new MarketplaceOrder();
        order.setBuyerId(request.buyerId());
        order.setListingId(request.listingId());
        order.setAmount(listing.getPrice());
        order.setStatus("CONFIRMED");
        MarketplaceOrder saved = orderRepository.save(order);

        eventPublisher.publish(
                "ORDER_PLACED",
                "ORDER",
                saved.getId().toString(),
                request.buyerId().toString(),
                "{\"listingId\":\"" + request.listingId() + "\",\"amount\":" + saved.getAmount() + "}"
        );

        return ApiResponse.ok("Order confirmed", Map.of(
                "orderId", saved.getId(),
                "listingId", saved.getListingId(),
                "amount", saved.getAmount(),
                "orderStatus", saved.getStatus(),
                "createdAt", saved.getCreatedAt()
        ));
    }

    @PostMapping("/listings/{listingId}/reviews")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    @CacheEvict(value = "listings", allEntries = true)
    public ApiResponse reviewListing(
            @PathVariable UUID listingId,
            @AuthenticationPrincipal AuthenticatedUser authenticatedUser,
            @Valid @RequestBody ListingReviewRequest request
    ) {
        if (!authenticatedUser.userId().equals(request.reviewerId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "A review can only be submitted for the signed-in user.");
        }
        MarketplaceListing listing = listingRepository.findByIdForUpdate(listingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Listing not found"));
        if (!"PUBLISHED".equalsIgnoreCase(listing.getStatus())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Listing not found");
        }
        boolean hasOrder = orderRepository.existsByBuyerIdAndListingIdAndStatusIgnoreCase(
                authenticatedUser.userId(), listingId, "CONFIRMED")
                || orderRepository.existsByBuyerIdAndListingIdAndStatusIgnoreCase(
                authenticatedUser.userId(), listingId, "PAID");
        if (!hasOrder) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "A confirmed order is required before reviewing a listing.");
        }
        if (reviewRepository.existsByListingIdAndReviewerId(listingId, authenticatedUser.userId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already reviewed this listing.");
        }

        ListingReview review = new ListingReview();
        review.setListingId(listingId);
        review.setReviewerId(authenticatedUser.userId());
        review.setRating(request.rating());
        review.setComment(request.comment().trim());
        reviewRepository.save(review);

        List<ListingReview> reviews = reviewRepository.findByListingId(listingId);
        double average = reviews.stream().mapToInt(ListingReview::getRating).average().orElse(0.0);
        listing.setAverageRating(average);
        listingRepository.save(listing);

        eventPublisher.publish(
                "LISTING_REVIEWED",
                "LISTING",
                listingId.toString(),
                authenticatedUser.userId().toString(),
                "{\"rating\":" + request.rating() + "}"
        );

        return ApiResponse.ok("Review added", Map.of("averageRating", average, "reviews", reviews.size()));
    }

    @GetMapping("/orders/user/{userId}")
    public List<MarketplaceOrderView> userOrders(
            @PathVariable UUID userId,
            @AuthenticationPrincipal AuthenticatedUser authenticatedUser
    ) {
        if (!authenticatedUser.userId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Orders can only be viewed by their buyer.");
        }
        List<MarketplaceOrder> orders = orderRepository.findByBuyerIdOrderByCreatedAtDesc(userId);
        if (orders.isEmpty()) {
            return List.of();
        }
        Set<UUID> listingIds = orders.stream().map(MarketplaceOrder::getListingId).collect(Collectors.toSet());
        Map<UUID, MarketplaceListing> listings = new HashMap<>();
        if (!listingIds.isEmpty()) {
            listingRepository.findAllById(listingIds).forEach(listing -> listings.put(listing.getId(), listing));
        }
        Set<UUID> reviewedListingIds = reviewRepository.findByListingIdInAndReviewerId(listingIds, userId).stream()
                .map(ListingReview::getListingId)
                .collect(Collectors.toSet());

        return orders.stream().map(order -> {
            MarketplaceListing listing = listings.get(order.getListingId());
            return new MarketplaceOrderView(
                    order.getId(),
                    order.getListingId(),
                    order.getAmount(),
                    order.getStatus(),
                    order.getCreatedAt(),
                    listing == null ? "Unavailable resource" : listing.getTitle(),
                    listing == null ? "Resource" : listing.getResourceType(),
                    listing == null ? null : listing.getImageUrl(),
                    reviewedListingIds.contains(order.getListingId()),
                    listing == null ? 0.0 : listing.getAverageRating()
            );
        }).toList();
    }

    @GetMapping("/listings/{listingId}/reviews")
    public List<ListingReviewView> listingReviews(@PathVariable UUID listingId) {
        MarketplaceListing listing = listingRepository.findById(listingId)
                .filter(item -> "PUBLISHED".equalsIgnoreCase(item.getStatus()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Listing not found"));
        return reviewRepository.findByListingIdOrderByCreatedAtDesc(listing.getId()).stream()
                .map(ListingReviewView::from)
                .toList();
    }
}

