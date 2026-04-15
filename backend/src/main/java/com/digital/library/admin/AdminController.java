package com.digital.library.admin;

import java.util.Map;
import java.util.UUID;

import com.digital.library.auth.AppUserRepository;
import com.digital.library.events.LearningEventRepository;
import com.digital.library.forum.ForumThread;
import com.digital.library.forum.ForumThreadRepository;
import com.digital.library.library.BookRepository;
import com.digital.library.marketplace.MarketplaceListingRepository;
import com.digital.library.marketplace.MarketplaceOrderRepository;
import com.digital.library.membership.MembershipPlanRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AppUserRepository userRepository;
    private final BookRepository bookRepository;
    private final MarketplaceListingRepository listingRepository;
    private final MarketplaceOrderRepository orderRepository;
    private final LearningEventRepository eventRepository;
    private final ForumThreadRepository forumThreadRepository;
    private final MembershipPlanRepository membershipPlanRepository;

    public AdminController(
            AppUserRepository userRepository,
            BookRepository bookRepository,
            MarketplaceListingRepository listingRepository,
            MarketplaceOrderRepository orderRepository,
            LearningEventRepository eventRepository,
            ForumThreadRepository forumThreadRepository,
            MembershipPlanRepository membershipPlanRepository
    ) {
        this.userRepository = userRepository;
        this.bookRepository = bookRepository;
        this.listingRepository = listingRepository;
        this.orderRepository = orderRepository;
        this.eventRepository = eventRepository;
        this.forumThreadRepository = forumThreadRepository;
        this.membershipPlanRepository = membershipPlanRepository;
    }

    @GetMapping("/overview")
    public Map<String, Object> overview() {
        return Map.of(
                "users", userRepository.count(),
                "books", bookRepository.count(),
                "services", listingRepository.count(),
                "orders", orderRepository.count(),
                "events", eventRepository.count(),
                "forumThreads", forumThreadRepository.count(),
                "membershipPlans", membershipPlanRepository.count()
        );
    }

    @GetMapping("/users")
    public Object users() {
        return userRepository.findAll();
    }

    @GetMapping("/books")
    public Object books() {
        return bookRepository.findAll();
    }

    @GetMapping("/services")
    public Object services() {
        return listingRepository.findAll();
    }

    @GetMapping("/orders")
    public Object orders() {
        return orderRepository.findAll();
    }

    @GetMapping("/events")
    public Object events() {
        return eventRepository.findAll();
    }

    @GetMapping("/forums")
    public Object forums() {
        return forumThreadRepository.findAll();
    }

    @GetMapping("/memberships")
    public Object memberships() {
        return membershipPlanRepository.findAll();
    }

    @PostMapping("/forums/{threadId}/lock")
    public Map<String, Object> lockThread(@PathVariable UUID threadId) {
        ForumThread thread = forumThreadRepository.findById(threadId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Thread not found"));
        thread.setStatus("LOCKED");
        forumThreadRepository.save(thread);
        return Map.of("status", "LOCKED", "threadId", thread.getId());
    }
}

