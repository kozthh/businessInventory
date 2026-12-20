package com.pizza.Shop.service.dto;

import com.pizza.Shop.entity.StockMovement;
import java.math.BigDecimal;
import java.time.Instant;

public record StockMovementResponse(
        String id,
        String itemId,
        BigDecimal quantityChange,
        String reason,
        Instant createdAt
) {

    public static StockMovementResponse from(StockMovement movement) {
        return new StockMovementResponse(
                movement.getId(),
                movement.getItemId(),
                movement.getQuantityChange(),
                movement.getReason(),
                movement.getCreatedAt());
    }
}
