package com.pizza.Shop.service.dto;

import com.pizza.Shop.entity.RecipeIngredient;
import java.math.BigDecimal;

public record ProductRecipeIngredientResponse(
        String inventoryItemId,
        BigDecimal quantityPerProduct
) {

    public static ProductRecipeIngredientResponse from(RecipeIngredient ingredient) {
        return new ProductRecipeIngredientResponse(
                ingredient.inventoryItemId(),
                ingredient.quantityPerProduct());
    }
}
