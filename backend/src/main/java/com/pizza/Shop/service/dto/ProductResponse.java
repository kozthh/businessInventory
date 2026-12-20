package com.pizza.Shop.service.dto;

import com.pizza.Shop.entity.Product;
import java.math.BigDecimal;

public record ProductResponse(
        String id,
        String name,
        BigDecimal price,
        boolean active
) {

    public static ProductResponse from(Product product) {
        return new ProductResponse(
                product.getId(),
                product.getName(),
                product.getPrice(),
                product.isActive());
    }
}
