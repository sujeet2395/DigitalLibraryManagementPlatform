package com.digital.library.auth;

import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

import com.digital.library.common.ApiResponse;
import com.digital.library.common.PlatformEventPublisher;
import com.digital.library.membership.MembershipPlan;
import com.digital.library.membership.MembershipPlanRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final Set<UserRole> PUBLIC_REGISTRATION_ROLES =
            EnumSet.complementOf(EnumSet.of(UserRole.ADMIN, UserRole.MODERATOR));

    private final AppUserRepository userRepository;
    private final MembershipPlanRepository membershipPlanRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthTokenService authTokenService;
    private final PlatformEventPublisher eventPublisher;

    public AuthController(
            AppUserRepository userRepository,
            MembershipPlanRepository membershipPlanRepository,
            PasswordEncoder passwordEncoder,
            AuthTokenService authTokenService,
            PlatformEventPublisher eventPublisher
    ) {
        this.userRepository = userRepository;
        this.membershipPlanRepository = membershipPlanRepository;
        this.passwordEncoder = passwordEncoder;
        this.authTokenService = authTokenService;
        this.eventPublisher = eventPublisher;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse register(@Valid @RequestBody RegisterRequest request) {
        if (userRepository.findByEmailIgnoreCase(request.email()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }
        if (!PUBLIC_REGISTRATION_ROLES.contains(request.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Selected role must be provisioned by an administrator");
        }

        AppUser user = new AppUser();
        user.setFullName(request.fullName());
        user.setEmail(request.email().toLowerCase());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(request.role());

        if (request.membershipPlanId() != null) {
            MembershipPlan plan = membershipPlanRepository.findById(request.membershipPlanId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Membership plan not found"));
            user.setMembershipPlan(plan);
        }

        AppUser saved = userRepository.save(user);
        eventPublisher.publish(
                "USER_REGISTERED",
                "USER",
                saved.getId().toString(),
                saved.getId().toString(),
                "{\"email\":\"" + saved.getEmail() + "\"}"
        );

        return ApiResponse.ok(
                "User registered",
                Map.of("userId", saved.getId(), "email", saved.getEmail(), "role", saved.getRole())
        );
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        AppUser user = userRepository.findByEmailIgnoreCase(request.email())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials"));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
        }

        String token = authTokenService.generateToken(user);

        return new AuthResponse(user.getId(), user.getFullName(), user.getEmail(), user.getRole(), token);
    }

    @GetMapping("/users/{id}")
    public ApiResponse getUser(@PathVariable String id) {
        AppUser user = userRepository.findById(java.util.UUID.fromString(id))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        return ApiResponse.ok("User profile", Map.of(
                "id", user.getId(),
                "fullName", user.getFullName(),
                "email", user.getEmail(),
                "role", user.getRole(),
                "membershipPlan", user.getMembershipPlan() == null ? "NONE" : user.getMembershipPlan().getName()
        ));
    }
}

