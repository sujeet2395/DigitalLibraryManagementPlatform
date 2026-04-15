package com.digital.library.analytics;

import java.time.OffsetDateTime;

import com.digital.library.common.PlatformEvent;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
public class AnalyticsEventConsumer {

    private final EventMetricRepository eventMetricRepository;

    public AnalyticsEventConsumer(EventMetricRepository eventMetricRepository) {
        this.eventMetricRepository = eventMetricRepository;
    }

    @KafkaListener(topics = "platform-events", groupId = "analytics-consumer-group")
    public void consume(PlatformEvent event) {
        EventMetric metric = eventMetricRepository.findByEventType(event.eventType())
                .orElseGet(() -> {
                    EventMetric fresh = new EventMetric();
                    fresh.setEventType(event.eventType());
                    fresh.setTotalCount(0L);
                    fresh.setLastUpdatedAt(OffsetDateTime.now());
                    return fresh;
                });

        metric.setTotalCount(metric.getTotalCount() + 1);
        metric.setLastUpdatedAt(OffsetDateTime.now());
        eventMetricRepository.save(metric);
    }
}

