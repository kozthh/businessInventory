package com.pizza.Shop.service.dto;

public record LoginResponse(
        String username,
        String token,
        String tokenType,
        long expiresInMillis
) {
}
