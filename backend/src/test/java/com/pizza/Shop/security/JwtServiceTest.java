package com.pizza.Shop.security;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class JwtServiceTest {

    @Test
    void credentialChangesInvalidatePreviouslyIssuedTokens() {
        JwtService jwtService = new JwtService(
                "01234567890123456789012345678912", 60_000);
        String token = jwtService.generateToken("owner", 0);

        assertThat(jwtService.isTokenValid(token, "owner", 0)).isTrue();
        assertThat(jwtService.isTokenValid(token, "owner", 1)).isFalse();
    }
}
