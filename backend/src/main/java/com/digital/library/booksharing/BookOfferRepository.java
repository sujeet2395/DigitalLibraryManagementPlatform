package com.digital.library.booksharing;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

interface BookOfferRepository extends JpaRepository<BookOffer, UUID> {
    List<BookOffer> findByStatusAndOwnerIdInOrderByCreatedAtDesc(BookOffer.Status status, List<UUID> owners);

    List<BookOffer> findByOwnerIdOrderByCreatedAtDesc(UUID ownerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from BookOffer o where o.id = :id")
    Optional<BookOffer> lockById(UUID id);
}

interface OfferPhotoRepository extends JpaRepository<OfferPhoto, UUID> {}
