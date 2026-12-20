package com.pizza.Shop.service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;

public record RemoveStockRequest(
        @NotNull @Positive BigDecimal quantity,
        @NotBlank String reason
) {
}
