package com.digital.library.forum;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ForumThreadRepository extends JpaRepository<ForumThread, UUID> {
}

