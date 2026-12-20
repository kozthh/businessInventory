package com.pizza.Shop.controller;

import com.pizza.Shop.service.InventoryService;
import com.pizza.Shop.service.UserService;
import com.pizza.Shop.service.dto.AddStockRequest;
import com.pizza.Shop.service.dto.CreateInventoryItemRequest;
import com.pizza.Shop.service.dto.InventoryItemResponse;
import com.pizza.Shop.service.dto.RemoveStockRequest;
import com.pizza.Shop.service.dto.StockMovementResponse;
import com.pizza.Shop.service.dto.UpdateInventoryItemRequest;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/inventory")
public class InventoryController {

    private final InventoryService inventoryService;
    private final UserService userService;

    public InventoryController(InventoryService inventoryService, UserService userService) {
        this.inventoryService = inventoryService;
        this.userService = userService;
    }

    @PostMapping("/items")
    @ResponseStatus(HttpStatus.CREATED)
    public InventoryItemResponse createItem(Authentication authentication,
                                             @Valid @RequestBody CreateInventoryItemRequest request) {
        return inventoryService.createItem(userService.getUserId(authentication.getName()), request);
    }

    @PutMapping("/items/{id}")
    public InventoryItemResponse updateItem(Authentication authentication,
                                            @PathVariable String id,
                                            @Valid @RequestBody UpdateInventoryItemRequest request) {
        return inventoryService.updateItem(
                userService.getUserId(authentication.getName()), id, request);
    }

    @GetMapping("/items/{id}")
    public InventoryItemResponse getById(Authentication authentication, @PathVariable String id) {
        return inventoryService.getById(userService.getUserId(authentication.getName()), id);
    }

    @GetMapping("/items")
    public List<InventoryItemResponse> listAll(Authentication authentication) {
        return inventoryService.listAll(userService.getUserId(authentication.getName()));
    }

    @GetMapping("/items/low-stock")
    public List<InventoryItemResponse> listLowStock(Authentication authentication) {
        return inventoryService.listLowStock(userService.getUserId(authentication.getName()));
    }

    @PostMapping("/items/{id}/stock/add")
    public InventoryItemResponse addStock(Authentication authentication,
                                          @PathVariable String id,
                                          @Valid @RequestBody AddStockRequest request) {
        return inventoryService.addStock(
                userService.getUserId(authentication.getName()), id, request);
    }

    @PostMapping("/items/{id}/stock/remove")
    public InventoryItemResponse removeStock(Authentication authentication,
                                             @PathVariable String id,
                                             @Valid @RequestBody RemoveStockRequest request) {
        return inventoryService.removeStock(
                userService.getUserId(authentication.getName()), id, request);
    }

    @GetMapping("/items/{id}/movements")
    public List<StockMovementResponse> getMovements(
            Authentication authentication, @PathVariable String id) {
        return inventoryService.getMovements(
                userService.getUserId(authentication.getName()), id);
    }
}
