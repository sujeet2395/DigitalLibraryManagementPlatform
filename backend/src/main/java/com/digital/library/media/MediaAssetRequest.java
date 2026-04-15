package com.digital.library.media;

import java.util.UUID;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record MediaAssetRequest(
        @NotBlank String ownerType,
        @NotNull UUID ownerId,
        @NotBlank String mediaType,
        @NotBlank String cdnUrl
) {
}

