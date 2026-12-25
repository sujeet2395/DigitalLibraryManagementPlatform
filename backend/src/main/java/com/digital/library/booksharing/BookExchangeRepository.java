package com.digital.library.booksharing;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

interface BookExchangeRepository extends JpaRepository<BookExchange, UUID> {
    List<BookExchange> findByInitiatorIdOrRecipientIdOrderByUpdatedAtDesc(UUID initiatorId, UUID recipientId);

    List<BookExchange> findByStatusOrderByUpdatedAtDesc(BookExchange.Status status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from BookExchange e where e.id = :id")
    Optional<BookExchange> lockById(UUID id);

    @Query("select e.id from BookExchange e where e.deadline <= :now order by e.deadline")
    List<UUID> findDue(Instant now, Pageable page);
}
