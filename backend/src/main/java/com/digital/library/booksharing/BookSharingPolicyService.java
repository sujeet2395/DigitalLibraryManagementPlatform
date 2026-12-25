package com.digital.library.booksharing;

import com.digital.library.auth.AuthenticatedUser;
import com.digital.library.auth.UserRole;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
class BookSharingPolicyService {
    private final BookSharingPolicyRepository policies;
    private final List<UUID> initialMembers;

    BookSharingPolicyService(BookSharingPolicyRepository policies,
                             @Value("${BOOK_SHARING_MEMBER_IDS:}") String memberIds) {
        this.policies = policies;
        this.initialMembers = java.util.Arrays.stream(memberIds.split(",")).map(String::strip)
                .filter(id -> !id.isEmpty()).map(UUID::fromString).distinct().toList();
    }

    @org.springframework.context.event.EventListener(org.springframework.boot.context.event.ApplicationReadyEvent.class)
    void initialize() {
        if (policies.existsById(1L)) return;
        BookSharingPolicy policy = new BookSharingPolicy();
        policy.memberIds.addAll(initialMembers);
        policy.enabled = !initialMembers.isEmpty();
        policies.save(policy);
    }

    BookSharingPolicy current() {
        return policies.findById(1L).orElseGet(() -> {
            BookSharingPolicy policy = new BookSharingPolicy();
            policy.memberIds.addAll(initialMembers);
            policy.enabled = !initialMembers.isEmpty();
            return policies.save(policy);
        });
    }

    boolean isMember(UUID id) {
        BookSharingPolicy policy = current();
        return policy.enabled && policy.memberIds.contains(id);
    }

    List<UUID> memberIds() {
        BookSharingPolicy policy = current();
        return policy.enabled ? List.copyOf(policy.memberIds) : List.of();
    }

    BookSharingPolicy update(boolean enabled, int valuePercent, int maximumGradeDistance, List<UUID> memberIds) {
        BookSharingPolicy policy = current();
        policy.enabled = enabled;
        policy.valueWarningPercent = valuePercent;
        policy.maximumGradeDistance = maximumGradeDistance;
        policy.memberIds.clear();
        policy.memberIds.addAll(Set.copyOf(memberIds));
        return policies.saveAndFlush(policy);
    }

    void requireAdmin(AuthenticatedUser user) {
        if (user == null || user.role() != UserRole.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Administrator access is required");
        }
    }
}
