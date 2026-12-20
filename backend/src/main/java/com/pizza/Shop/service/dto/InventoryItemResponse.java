package com.pizza.Shop.service.dto;

import com.pizza.Shop.entity.InventoryItem;
import java.math.BigDecimal;
import java.time.Instant;

public record InventoryItemResponse(
        String id,
        String name,
        String unit,
        BigDecimal quantity,
        BigDecimal reorderLevel,
        BigDecimal price,
        Instant boughtDate,
        Instant updatedAt
) {

    public static InventoryItemResponse from(InventoryItem item) {
        return new InventoryItemResponse(
                item.getId(),
                item.getName(),
                item.getUnit(),
                item.getQuantity(),
                item.getReorderLevel(),
                item.getPrice(),
                item.getBoughtDate(),
                item.getUpdatedAt());
    }
}
