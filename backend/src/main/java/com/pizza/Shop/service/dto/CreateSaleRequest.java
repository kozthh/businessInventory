package com.pizza.Shop.service.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public record CreateSaleRequest(
        String paymentMethod,
        @NotEmpty @Valid List<SaleLine> lines
) {
}
