package com.digital.library.membership;

import java.util.List;
import java.util.Map;

import com.digital.library.common.ApiResponse;
import com.digital.library.common.PlatformEventPublisher;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/memberships")
public class MembershipController {

    private final MembershipPlanRepository membershipPlanRepository;
    private final PlatformEventPublisher eventPublisher;

    public MembershipController(MembershipPlanRepository membershipPlanRepository, PlatformEventPublisher eventPublisher) {
        this.membershipPlanRepository = membershipPlanRepository;
        this.eventPublisher = eventPublisher;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse create(@Valid @RequestBody MembershipPlanRequest request) {
        MembershipPlan plan = new MembershipPlan();
        plan.setName(request.name());
        plan.setPrice(request.price());
        plan.setDurationDays(request.durationDays());
        plan.setFeatures(request.features());
        MembershipPlan saved = membershipPlanRepository.save(plan);

        eventPublisher.publish(
                "MEMBERSHIP_PLAN_CREATED",
                "MEMBERSHIP",
                saved.getId().toString(),
                "system",
                "{\"name\":\"" + saved.getName() + "\"}"
        );

        return ApiResponse.ok("Membership plan created", Map.of("id", saved.getId()));
    }

    @GetMapping
    public List<MembershipPlan> list() {
        return membershipPlanRepository.findAll();
    }
}

