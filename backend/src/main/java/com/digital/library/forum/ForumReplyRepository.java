package com.digital.library.forum;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ForumReplyRepository extends JpaRepository<ForumReply, UUID> {
    List<ForumReply> findByThreadId(UUID threadId);
}

