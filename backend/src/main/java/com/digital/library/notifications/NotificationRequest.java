package com.digital.library.notifications;

import java.util.UUID;

public record NotificationRequest(UUID userId, String message, String eventType) {
}

