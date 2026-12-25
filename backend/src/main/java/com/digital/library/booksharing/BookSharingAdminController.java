package com.digital.library.booksharing;

import static com.digital.library.booksharing.BookSharingContracts.*;

import com.digital.library.auth.AppUser;
import com.digital.library.auth.AppUserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import com.digital.library.auth.AuthenticatedUser;
import org.springframework.validation.annotation.Validated;

@RestController
@Validated
@RequestMapping("/api/book-sharing/admin")
class BookSharingAdminController {
    record SettingsView(boolean enabled, int valueWarningPercent, int maximumGradeDistance,
                        List<MemberView> members) {}
    record MemberView(UUID id, String fullName, String email, String role) {}
    record SettingsInput(boolean enabled, @Min(0) @Max(100) int valueWarningPercent,
                         @Min(0) @Max(3) int maximumGradeDistance, @NotNull @Size(max = 500) List<UUID> memberIds) {}
    record PreviewView(String firstTitle, String secondTitle, BookOffer.Grade firstGrade, BookOffer.Grade secondGrade,
                       BigDecimal firstValue, BigDecimal secondValue, BigDecimal difference,
                       boolean valueWarning, boolean gradeWarning) {}

    private final BookSharingPolicyService policies;
    private final AppUserRepository users;

    BookSharingAdminController(BookSharingPolicyService policies, AppUserRepository users) {
        this.policies = policies;
        this.users = users;
    }

    @GetMapping("/settings")
    SettingsView settings(@AuthenticationPrincipal AuthenticatedUser actor) {
        policies.requireAdmin(actor);
        BookSharingPolicy policy = policies.current();
        return new SettingsView(policy.enabled, policy.valueWarningPercent, policy.maximumGradeDistance,
                policy.memberIds.stream().map(users::findById).flatMap(java.util.Optional::stream)
                        .map(BookSharingAdminController::memberView)
                        .sorted(java.util.Comparator.comparing(MemberView::fullName, String.CASE_INSENSITIVE_ORDER))
                        .toList());
    }

    @PutMapping("/settings")
    SettingsView update(@AuthenticationPrincipal AuthenticatedUser actor, @Valid @RequestBody SettingsInput input) {
        policies.requireAdmin(actor);
        if (input.enabled() && input.memberIds().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Add at least one approved member or disable Book Sharing");
        }
        List<AppUser> accounts = users.findAllById(input.memberIds());
        if (accounts.size() != input.memberIds().stream().distinct().count()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "One or more selected accounts no longer exist");
        }
        BookSharingPolicy policy = policies.update(input.enabled(), input.valueWarningPercent(),
                input.maximumGradeDistance(), input.memberIds());
        return new SettingsView(policy.enabled, policy.valueWarningPercent, policy.maximumGradeDistance,
                accounts.stream().map(BookSharingAdminController::memberView)
                        .sorted(java.util.Comparator.comparing(MemberView::fullName, String.CASE_INSENSITIVE_ORDER))
                        .toList());
    }

    @GetMapping("/members")
    List<MemberView> members(@AuthenticationPrincipal AuthenticatedUser actor,
                             @RequestParam(defaultValue = "") String q) {
        policies.requireAdmin(actor);
        String query = q.strip();
        List<AppUser> accounts = query.isBlank() ? users.findAll() :
                users.findByFullNameContainingIgnoreCaseOrEmailContainingIgnoreCase(query, query);
        return accounts.stream().limit(50).map(BookSharingAdminController::memberView)
                .sorted(java.util.Comparator.comparing(MemberView::fullName, String.CASE_INSENSITIVE_ORDER)).toList();
    }

    @GetMapping("/matching-preview")
    List<PreviewView> preview(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @RequestParam(defaultValue = "20") @Min(0) @Max(100) int valueWarningPercent,
            @RequestParam(defaultValue = "1") @Min(0) @Max(3) int maximumGradeDistance) {
        policies.requireAdmin(actor);
        return List.of(
                preview("Practical Algorithms", "Design Patterns", BookOffer.Grade.GOOD, BookOffer.Grade.VERY_GOOD,
                        "20.00", "18.00", valueWarningPercent, maximumGradeDistance),
                preview("The Reading Room", "Field Notes", BookOffer.Grade.GOOD, BookOffer.Grade.GOOD,
                        "24.00", "12.00", valueWarningPercent, maximumGradeDistance),
                preview("Atlas of Architecture", "Color and Form", BookOffer.Grade.LIKE_NEW, BookOffer.Grade.ACCEPTABLE,
                        "15.00", "15.00", valueWarningPercent, maximumGradeDistance),
                preview("Botanical Studies", "Modern Essays", BookOffer.Grade.VERY_GOOD, BookOffer.Grade.ACCEPTABLE,
                        "30.00", "18.00", valueWarningPercent, maximumGradeDistance));
    }

    private static PreviewView preview(String firstTitle, String secondTitle, BookOffer.Grade firstGrade,
                                       BookOffer.Grade secondGrade, String firstValue, String secondValue,
                                       int valuePercent, int gradeDistance) {
        BigDecimal first = new BigDecimal(firstValue);
        BigDecimal second = new BigDecimal(secondValue);
        Comparison comparison = compareCopies(first, second, firstGrade, secondGrade, valuePercent, gradeDistance);
        return new PreviewView(firstTitle, secondTitle, firstGrade, secondGrade, first, second,
                comparison.difference(), comparison.valueWarning(), comparison.gradeWarning());
    }

    private static MemberView memberView(AppUser user) {
        return new MemberView(user.getId(), user.getFullName(), user.getEmail(), user.getRole().name());
    }
}
