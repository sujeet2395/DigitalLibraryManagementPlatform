package com.digital.library.booksharing;

import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.JoinColumn;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "book_sharing_policy")
class BookSharingPolicy {
    @Id
    Long id = 1L;

    @Column(nullable = false)
    boolean enabled = true;

    @Column(nullable = false)
    int valueWarningPercent = 20;

    @Column(nullable = false)
    int maximumGradeDistance = 1;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "book_sharing_members", joinColumns = @JoinColumn(name = "policy_id"))
    @Column(name = "user_id", nullable = false)
    Set<UUID> memberIds = new HashSet<>();
}
