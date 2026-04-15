package com.digital.library.forum;

import java.util.UUID;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record ThreadRequest(
        @NotNull UUID userId,
        @NotBlank String title,
        @NotBlank String content
) {
}

