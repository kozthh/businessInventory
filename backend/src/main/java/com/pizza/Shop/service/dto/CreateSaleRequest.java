package com.pizza.Shop.service.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public record CreateSaleRequest(
        String paymentMethod,
        @NotEmpty List<@NotNull @Valid SaleLine> lines
) {
}
