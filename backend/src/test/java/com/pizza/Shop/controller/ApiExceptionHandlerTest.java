package com.pizza.Shop.controller;

import static org.assertj.core.api.Assertions.assertThat;

import com.pizza.Shop.service.exception.DuplicateResourceException;
import com.pizza.Shop.service.exception.InsufficientStockException;
import com.pizza.Shop.service.exception.InvalidRequestException;
import com.pizza.Shop.service.exception.ResourceNotFoundException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class ApiExceptionHandlerTest {

    private final ApiExceptionHandler exceptionHandler = new ApiExceptionHandler();

    @Test
    void mapsInvalidRequestsToBadRequest() {
        assertThat(exceptionHandler.handleInvalidRequest(
                new InvalidRequestException("invalid")).getStatusCode())
                .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void mapsMissingResourcesToNotFound() {
        assertThat(exceptionHandler.handleNotFound(
                new ResourceNotFoundException("missing")).getStatusCode())
                .isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void mapsDuplicateResourcesAndInsufficientStockToConflict() {
        assertThat(exceptionHandler.handleConflict(
                new DuplicateResourceException("duplicate")).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
        assertThat(exceptionHandler.handleInsufficientStock(
                new InsufficientStockException("insufficient")).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
    }
}
