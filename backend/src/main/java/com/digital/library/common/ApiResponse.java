package com.digital.library.common;

import java.time.OffsetDateTime;
import java.util.Map;

public record ApiResponse(
        String status,
        String message,
        OffsetDateTime timestamp,
        Map<String, Object> data
) {
    public static ApiResponse ok(String message, Map<String, Object> data) {
        return new ApiResponse("SUCCESS", message, OffsetDateTime.now(), data);
    }
}

