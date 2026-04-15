package com.digital.library.analytics;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface EventMetricRepository extends JpaRepository<EventMetric, UUID> {
    Optional<EventMetric> findByEventType(String eventType);
}

