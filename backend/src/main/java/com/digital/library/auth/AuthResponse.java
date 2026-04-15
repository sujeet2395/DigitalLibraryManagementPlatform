package com.digital.library.auth;

import java.util.UUID;

public record AuthResponse(
        UUID userId,
        String fullName,
        String email,
        UserRole role,
        String accessToken
) {
}

