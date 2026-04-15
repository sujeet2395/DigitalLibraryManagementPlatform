package com.digital.library.events;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface LearningEventRepository extends JpaRepository<LearningEvent, UUID> {
}

