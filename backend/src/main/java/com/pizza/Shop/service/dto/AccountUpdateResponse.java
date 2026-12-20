package com.pizza.Shop.service.dto;

public record AccountUpdateResponse(
        String username,
        String token,
        String tokenType,
        long expiresInMillis
) {
}
