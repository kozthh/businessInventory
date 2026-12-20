package com.pizza.Shop.services.dto;

import java.math.BigDecimal;
import java.math.RoundingMode;

public record BestSellerRow(String name, long qtySold, BigDecimal revenue) {

    public BestSellerRow {
        revenue = revenue.setScale(2, RoundingMode.HALF_UP);
    }
}
