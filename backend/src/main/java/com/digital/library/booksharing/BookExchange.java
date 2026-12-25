package com.digital.library.booksharing;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "book_sharing_exchanges", indexes = {
        @Index(columnList = "initiatorId,updatedAt"),
        @Index(columnList = "recipientId,updatedAt"),
        @Index(columnList = "deadline")
})
class BookExchange {
    enum Status { PROPOSED, AGREED, SCHEDULED, DISPUTED, COMPLETED, CANCELLED, EXPIRED, STAFF_RESOLVED }
    enum Problem { NO_SHOW, CONDITION_MISMATCH, OTHER, CONFIRMATION_TIMEOUT }

    @Id
    @GeneratedValue
    UUID id;
    @Column(nullable = false)
    UUID initiatorId;
    @Column(nullable = false)
    UUID recipientId;
    // Offer descriptions are immutable. These references preserve the terms participants reviewed.
    @Column(nullable = false)
    UUID offeredCopyId;
    @Column(nullable = false)
    UUID requestedCopyId;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    Status status = Status.PROPOSED;
    int termsVersion = 1;
    Instant initiatorAcceptedAt;
    Instant recipientAcceptedAt;
    int pickupVersion;
    UUID pickupProposedBy;
    @Column(length = 180)
    String pickupPlace;
    Instant pickupAt;
    @Column(length = 80)
    String pickupZone;
    Instant initiatorConfirmedAt;
    Instant recipientConfirmedAt;
    @Enumerated(EnumType.STRING)
    Problem problem;
    @Column(length = 1000)
    String problemNotes;
    UUID reportedBy;
    UUID decidedBy;
    @Column(length = 1000)
    String resolution;
    Instant deadline;
    @Column(nullable = false)
    Instant updatedAt;

    boolean hasConfirmation() {
        return initiatorConfirmedAt != null || recipientConfirmedAt != null;
    }
}
