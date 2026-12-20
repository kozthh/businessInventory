package com.pizza.Shop.services.dto;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;

public record SalesPerDayPoint(LocalDate date, BigDecimal totalSales, long orders) {

    public SalesPerDayPoint {
        totalSales = totalSales.setScale(2, RoundingMode.HALF_UP);
    }
}
