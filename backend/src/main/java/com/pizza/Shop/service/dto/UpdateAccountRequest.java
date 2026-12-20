package com.pizza.Shop.service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateAccountRequest(
        @NotBlank String currentPassword,
        @Size(min = 3, max = 50)
        @Pattern(regexp = "^[A-Za-z0-9][A-Za-z0-9._-]*$")
        String username,
        @Size(min = 8, max = 72)
        String newPassword
) {
}
