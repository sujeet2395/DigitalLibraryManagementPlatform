package com.digital.library.membership;

import java.math.BigDecimal;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record MembershipPlanRequest(
        @NotBlank String name,
        @NotNull BigDecimal price,
        @NotNull @Min(1) Integer durationDays,
        @NotBlank String features
) {
}

