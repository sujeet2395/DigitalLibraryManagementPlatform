package com.digital.library.notifications;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificationRepository extends JpaRepository<NotificationMessage, UUID> {
    List<NotificationMessage> findByUserIdOrderByCreatedAtDesc(UUID userId);
}

