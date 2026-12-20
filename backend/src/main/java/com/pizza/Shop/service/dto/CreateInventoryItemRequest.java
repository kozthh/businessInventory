package com.pizza.Shop.service.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import java.math.BigDecimal;

public record CreateInventoryItemRequest(
        @NotBlank String name,
        @NotBlank String unit,
        @NotNull @PositiveOrZero BigDecimal initialQuantity,
        @NotNull @PositiveOrZero BigDecimal reorderLevel,
        @NotNull @DecimalMin("0.01") BigDecimal price
) {
}
