package com.digital.library.notifications;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationRepository notificationRepository;

    public NotificationController(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @GetMapping("/user/{userId}")
    public List<NotificationMessage> userNotifications(@PathVariable UUID userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> manualNotification(@RequestBody NotificationRequest request) {
        NotificationMessage notification = new NotificationMessage();
        notification.setUserId(request.userId());
        notification.setEventType(request.eventType() == null ? "CUSTOM" : request.eventType());
        notification.setMessage(request.message());
        NotificationMessage saved = notificationRepository.save(notification);

        return Map.of("notificationId", saved.getId(), "createdAt", saved.getCreatedAt());
    }
}

