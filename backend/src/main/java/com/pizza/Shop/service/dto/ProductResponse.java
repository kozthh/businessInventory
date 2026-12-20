package com.pizza.Shop.service.dto;

import com.pizza.Shop.entity.Product;
import java.math.BigDecimal;
import java.util.List;

public record ProductResponse(
        String id,
        String name,
        BigDecimal price,
        boolean active,
        List<ProductRecipeIngredientResponse> recipe
) {

    public static ProductResponse from(Product product) {
        return new ProductResponse(
                product.getId(),
                product.getName(),
                product.getPrice(),
                product.isActive(),
                product.getRecipe() == null
                        ? List.of()
                        : product.getRecipe().stream()
                                .map(ProductRecipeIngredientResponse::from)
                                .toList());
    }
}
