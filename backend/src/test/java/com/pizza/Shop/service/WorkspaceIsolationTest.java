package com.pizza.Shop.service;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.pizza.Shop.repositories.InventoryItemRepository;
import com.pizza.Shop.repositories.ProductRepository;
import com.pizza.Shop.repositories.SaleRepository;
import com.pizza.Shop.repositories.StockMovementRepository;
import com.pizza.Shop.service.exception.ResourceNotFoundException;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.mongodb.core.MongoTemplate;

@ExtendWith(MockitoExtension.class)
class WorkspaceIsolationTest {

    @Mock
    private InventoryItemRepository inventoryItemRepository;

    @Mock
    private StockMovementRepository stockMovementRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private SaleRepository saleRepository;

    @Mock
    private MongoTemplate mongoTemplate;

    private InventoryService inventoryService;
    private ProductService productService;
    private SaleService saleService;

    @BeforeEach
    void setUp() {
        inventoryService = new InventoryService(
                inventoryItemRepository, stockMovementRepository, mongoTemplate);
        productService = new ProductService(productRepository, inventoryItemRepository);
        saleService = new SaleService(saleRepository, productRepository, inventoryService);
    }

    @Test
    void inventoryItemsAreLookedUpWithinTheAuthenticatedWorkspace() {
        when(inventoryItemRepository.findByIdAndOwnerId("item-1", "alice"))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> inventoryService.getById("alice", "item-1"))
                .isInstanceOf(ResourceNotFoundException.class);

        verify(inventoryItemRepository).findByIdAndOwnerId("item-1", "alice");
        verify(inventoryItemRepository, never()).findById(anyString());
    }

    @Test
    void stockMovementsAreNotReadForItemsOutsideTheWorkspace() {
        when(inventoryItemRepository.findByIdAndOwnerId("item-1", "alice"))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> inventoryService.getMovements("alice", "item-1"))
                .isInstanceOf(ResourceNotFoundException.class);

        verify(stockMovementRepository, never())
                .findAllByOwnerIdAndItemIdOrderByCreatedAtDesc(anyString(), anyString());
    }

    @Test
    void productsAreLookedUpWithinTheAuthenticatedWorkspace() {
        when(productRepository.findByIdAndOwnerId("product-1", "alice"))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> productService.getById("alice", "product-1"))
                .isInstanceOf(ResourceNotFoundException.class);

        verify(productRepository).findByIdAndOwnerId("product-1", "alice");
        verify(productRepository, never()).findById(anyString());
    }

    @Test
    void salesAreLookedUpWithinTheAuthenticatedWorkspace() {
        when(saleRepository.findByIdAndOwnerId("sale-1", "alice"))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> saleService.getById("alice", "sale-1"))
                .isInstanceOf(ResourceNotFoundException.class);

        verify(saleRepository).findByIdAndOwnerId("sale-1", "alice");
        verify(saleRepository, never()).findById(anyString());
    }
}
