package com.digital.library.events;

import java.util.UUID;

import jakarta.validation.constraints.NotNull;

public record EventRegistrationRequest(
        @NotNull UUID userId,
        @NotNull UUID eventId
) {
}

