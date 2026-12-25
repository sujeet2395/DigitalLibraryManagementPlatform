package com.digital.library.booksharing;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "book_sharing_offers", indexes = @Index(columnList = "status,createdAt"))
class BookOffer {
    enum Grade { ACCEPTABLE, GOOD, VERY_GOOD, LIKE_NEW }
    enum Status { AVAILABLE, HELD, EXCHANGED, WITHDRAWN }

    @Id
    @GeneratedValue
    UUID id;
    @Column(nullable = false)
    UUID ownerId;
    @Column(nullable = false, length = 160)
    String title;
    @Column(nullable = false, length = 120)
    String author;
    @Column(length = 20)
    String isbn;
    @Column(length = 80)
    String edition;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    Grade grade;
    @Column(nullable = false, length = 1000)
    String damageNotes;
    @Column(nullable = false, precision = 10, scale = 2)
    BigDecimal declaredValue;
    @Column(nullable = false, length = 80)
    String pickupArea;
    @Column(nullable = false)
    boolean hasPhoto;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    Status status = Status.AVAILABLE;
    @Column(nullable = false)
    Instant createdAt;
}
