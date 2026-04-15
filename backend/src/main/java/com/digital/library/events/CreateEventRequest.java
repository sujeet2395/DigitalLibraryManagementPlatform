package com.digital.library.events;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateEventRequest(
        @NotNull UUID organizerId,
        @NotBlank String title,
        @NotBlank String description,
        @NotNull @Future OffsetDateTime eventDate,
        @NotNull @Min(1) Integer capacity,
        @NotNull BigDecimal ticketPrice,
        @NotBlank String eventType
) {
}

