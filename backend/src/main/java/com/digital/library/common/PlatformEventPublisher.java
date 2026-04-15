package com.digital.library.common;

import java.time.OffsetDateTime;

import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Component
public class PlatformEventPublisher {

    private final KafkaTemplate<String, PlatformEvent> kafkaTemplate;

    public PlatformEventPublisher(KafkaTemplate<String, PlatformEvent> kafkaTemplate) {
        this.kafkaTemplate = kafkaTemplate;
    }

    public void publish(String eventType, String aggregateType, String aggregateId, String actorId, String payload) {
        PlatformEvent event = new PlatformEvent(
                eventType,
                aggregateType,
                aggregateId,
                actorId,
                OffsetDateTime.now(),
                payload
        );
        kafkaTemplate.send("platform-events", aggregateType + ":" + aggregateId, event);
    }
}

