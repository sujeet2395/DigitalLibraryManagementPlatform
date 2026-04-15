package com.digital.library.notifications;

import java.util.UUID;

import com.digital.library.common.PlatformEvent;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
public class NotificationEventConsumer {

    private final NotificationRepository notificationRepository;

    public NotificationEventConsumer(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @KafkaListener(topics = "platform-events", groupId = "notification-consumer-group")
    public void consume(PlatformEvent event) {
        if (!event.eventType().endsWith("REGISTERED")
                && !event.eventType().endsWith("PLACED")
                && !event.eventType().endsWith("BORROWED")) {
            return;
        }

        NotificationMessage message = new NotificationMessage();
        try {
            message.setUserId(UUID.fromString(event.actorId()));
        } catch (Exception ignored) {
            message.setUserId(null);
        }
        message.setEventType(event.eventType());
        message.setMessage("Notification: " + event.eventType() + " for " + event.aggregateType() + " " + event.aggregateId());
        notificationRepository.save(message);
    }
}

