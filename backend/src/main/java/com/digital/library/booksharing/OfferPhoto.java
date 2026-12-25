package com.digital.library.booksharing;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "book_sharing_photos")
class OfferPhoto {
    @Id
    UUID id;
    @Column(nullable = false)
    byte[] contents;

    protected OfferPhoto() {}

    OfferPhoto(UUID id, byte[] contents) {
        this.id = id;
        this.contents = contents;
    }
}
