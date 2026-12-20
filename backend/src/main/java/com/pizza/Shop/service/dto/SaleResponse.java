package com.pizza.Shop.service.dto;

import com.pizza.Shop.entity.Sale;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record SaleResponse(
        String id,
        String paymentMethod,
        List<SaleItemResponse> items,
        BigDecimal totalAmount,
        Instant createdAt
) {

    public static SaleResponse from(Sale sale) {
        return new SaleResponse(
                sale.getId(),
                sale.getPaymentMethod(),
                sale.getItems().stream().map(SaleItemResponse::from).toList(),
                sale.getTotalAmount(),
                sale.getCreatedAt());
    }
}
