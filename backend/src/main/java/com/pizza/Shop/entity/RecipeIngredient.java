package com.pizza.Shop.entity;

import java.math.BigDecimal;

public record RecipeIngredient(String inventoryItemId, BigDecimal quantityPerProduct) {
}
