package com.digital.library.common;

import java.time.OffsetDateTime;

public record PlatformEvent(
        String eventType,
        String aggregateType,
        String aggregateId,
        String actorId,
        OffsetDateTime occurredAt,
        String payload
) {
}

