package com.pizza.Shop.service.dto;

import com.pizza.Shop.entity.SaleItem;
import java.math.BigDecimal;

public record SaleItemResponse(
        String productId,
        String name,
        Integer quantity,
        BigDecimal unitPrice
) {

    public static SaleItemResponse from(SaleItem item) {
        return new SaleItemResponse(
                item.getProductId(),
                item.getName(),
                item.getQuantity(),
                item.getUnitPrice());
    }
}
