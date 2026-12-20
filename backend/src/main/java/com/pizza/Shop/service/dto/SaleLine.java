package com.pizza.Shop.service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record SaleLine(
        @NotBlank String productId,
        @NotNull @Positive Integer quantity
) {
}
