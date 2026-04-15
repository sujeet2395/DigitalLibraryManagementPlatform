package com.digital.library.forum;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.digital.library.common.ApiResponse;
import com.digital.library.common.PlatformEventPublisher;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/forum")
public class ForumController {

    private final ForumThreadRepository threadRepository;
    private final ForumReplyRepository replyRepository;
    private final PlatformEventPublisher eventPublisher;

    public ForumController(
            ForumThreadRepository threadRepository,
            ForumReplyRepository replyRepository,
            PlatformEventPublisher eventPublisher
    ) {
        this.threadRepository = threadRepository;
        this.replyRepository = replyRepository;
        this.eventPublisher = eventPublisher;
    }

    @PostMapping("/threads")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse createThread(@Valid @RequestBody ThreadRequest request) {
        ForumThread thread = new ForumThread();
        thread.setUserId(request.userId());
        thread.setTitle(request.title());
        thread.setContent(request.content());
        thread.setStatus("OPEN");
        ForumThread saved = threadRepository.save(thread);

        eventPublisher.publish(
                "THREAD_CREATED",
                "THREAD",
                saved.getId().toString(),
                saved.getUserId().toString(),
                "{\"title\":\"" + saved.getTitle() + "\"}"
        );

        return ApiResponse.ok("Thread created", Map.of("threadId", saved.getId()));
    }

    @GetMapping("/threads")
    public List<ForumThread> listThreads() {
        return threadRepository.findAll();
    }

    @PostMapping("/threads/{threadId}/replies")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse addReply(@PathVariable UUID threadId, @Valid @RequestBody ReplyRequest request) {
        ForumThread thread = threadRepository.findById(threadId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Thread not found"));

        if ("LOCKED".equalsIgnoreCase(thread.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thread is locked by moderator");
        }

        ForumReply reply = new ForumReply();
        reply.setThreadId(threadId);
        reply.setUserId(request.userId());
        reply.setContent(request.content());
        ForumReply saved = replyRepository.save(reply);

        eventPublisher.publish(
                "THREAD_REPLIED",
                "REPLY",
                saved.getId().toString(),
                request.userId().toString(),
                "{\"threadId\":\"" + threadId + "\"}"
        );

        return ApiResponse.ok("Reply added", Map.of("replyId", saved.getId()));
    }

    @GetMapping("/threads/{threadId}/replies")
    public List<ForumReply> listReplies(@PathVariable UUID threadId) {
        return replyRepository.findByThreadId(threadId);
    }

    @PostMapping("/threads/{threadId}/lock")
    public ApiResponse lockThread(@PathVariable UUID threadId) {
        ForumThread thread = threadRepository.findById(threadId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Thread not found"));
        thread.setStatus("LOCKED");
        threadRepository.save(thread);

        eventPublisher.publish(
                "THREAD_LOCKED",
                "THREAD",
                thread.getId().toString(),
                "moderator",
                "{}"
        );

        return ApiResponse.ok("Thread locked", Map.of("threadId", thread.getId()));
    }
}

