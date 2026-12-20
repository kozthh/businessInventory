package com.pizza.Shop.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.pizza.Shop.entity.Product;
import com.pizza.Shop.entity.RecipeIngredient;
import com.pizza.Shop.entity.Sale;
import com.pizza.Shop.repositories.ProductRepository;
import com.pizza.Shop.repositories.SaleRepository;
import com.pizza.Shop.service.dto.CreateSaleRequest;
import com.pizza.Shop.service.dto.InventoryItemResponse;
import com.pizza.Shop.service.dto.SaleLine;
import com.pizza.Shop.service.exception.InsufficientStockException;
import com.pizza.Shop.service.exception.InvalidRequestException;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class SaleServiceTest {

    @Mock
    private SaleRepository saleRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private InventoryService inventoryService;

    private SaleService saleService;

    @BeforeEach
    void setUp() {
        saleService = new SaleService(saleRepository, productRepository, inventoryService);
    }

    @Test
    void aggregatesRecipeRequirementsAndDeductsStockForSale() {
        Product pizza = product("pizza", "Pepperoni", "10.00", "2.50");
        Product bread = product("bread", "Garlic bread", "4.00", "1.50");
        when(productRepository.findByIdAndOwnerId("pizza", "owner"))
                .thenReturn(Optional.of(pizza));
        when(productRepository.findByIdAndOwnerId("bread", "owner"))
                .thenReturn(Optional.of(bread));
        when(inventoryService.getById("owner", "flour"))
                .thenReturn(new InventoryItemResponse(
                        "flour", "Flour", "kg", new BigDecimal("10"), BigDecimal.ZERO,
                        BigDecimal.ONE, null, null));
        when(saleRepository.save(any(Sale.class))).thenAnswer(invocation -> {
            Sale sale = invocation.getArgument(0);
            sale.setId("sale-1");
            return sale;
        });

        var sale = saleService.recordSale(
                "owner",
                new CreateSaleRequest("Cash", List.of(
                        new SaleLine("pizza", 2),
                        new SaleLine("bread", 1))));

        assertThat(sale.totalAmount()).isEqualByComparingTo("24.00");
        verify(inventoryService).removeStock(
                eq("owner"),
                eq("flour"),
                argThat(request -> request.quantity().compareTo(new BigDecimal("6.50")) == 0
                        && request.reason().equals("Sale sale-1")));
    }

    @Test
    void rejectsSaleBeforeSavingWhenIngredientsAreInsufficient() {
        Product pizza = product("pizza", "Pepperoni", "10.00", "2.50");
        when(productRepository.findByIdAndOwnerId("pizza", "owner"))
                .thenReturn(Optional.of(pizza));
        when(inventoryService.getById("owner", "flour"))
                .thenReturn(new InventoryItemResponse(
                        "flour", "Flour", "kg", new BigDecimal("4"), BigDecimal.ZERO,
                        BigDecimal.ONE, null, null));

        assertThatThrownBy(() -> saleService.recordSale(
                "owner",
                new CreateSaleRequest("Cash", List.of(new SaleLine("pizza", 2)))))
                .isInstanceOf(InsufficientStockException.class);

        verify(saleRepository, never()).save(any(Sale.class));
        verify(inventoryService, never()).removeStock(any(), any(), any());
    }

    @Test
    void rejectsProductsWithoutRecipes() {
        Product product = new Product();
        product.setId("pizza");
        product.setName("Pepperoni");
        product.setPrice(new BigDecimal("10.00"));
        when(productRepository.findByIdAndOwnerId("pizza", "owner"))
                .thenReturn(Optional.of(product));

        assertThatThrownBy(() -> saleService.recordSale(
                "owner",
                new CreateSaleRequest("Cash", List.of(new SaleLine("pizza", 1)))))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("must have a recipe");

        verify(saleRepository, never()).save(any(Sale.class));
    }

    private Product product(
            String id, String name, String price, String flourPerProduct) {
        Product product = new Product();
        product.setId(id);
        product.setName(name);
        product.setPrice(new BigDecimal(price));
        product.setRecipe(List.of(new RecipeIngredient(
                "flour", new BigDecimal(flourPerProduct))));
        return product;
    }
}
