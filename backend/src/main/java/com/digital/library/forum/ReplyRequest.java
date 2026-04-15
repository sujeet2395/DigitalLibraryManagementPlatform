package com.digital.library.forum;

import java.util.UUID;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record ReplyRequest(
        @NotNull UUID userId,
        @NotBlank String content
) {
}

