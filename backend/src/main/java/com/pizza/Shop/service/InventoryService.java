package com.pizza.Shop.service;

import com.pizza.Shop.entity.InventoryItem;
import com.pizza.Shop.entity.StockMovement;
import com.pizza.Shop.repositories.InventoryItemRepository;
import com.pizza.Shop.repositories.StockMovementRepository;
import com.pizza.Shop.service.dto.AddStockRequest;
import com.pizza.Shop.service.dto.CreateInventoryItemRequest;
import com.pizza.Shop.service.dto.InventoryItemResponse;
import com.pizza.Shop.service.dto.RemoveStockRequest;
import com.pizza.Shop.service.dto.StockMovementResponse;
import com.pizza.Shop.service.dto.UpdateInventoryItemRequest;
import com.pizza.Shop.service.exception.DuplicateResourceException;
import com.pizza.Shop.service.exception.InsufficientStockException;
import com.pizza.Shop.service.exception.InvalidRequestException;
import com.pizza.Shop.service.exception.ResourceNotFoundException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InventoryService {

    private final InventoryItemRepository inventoryItemRepository;
    private final StockMovementRepository stockMovementRepository;
    private final MongoTemplate mongoTemplate;

    public InventoryService(InventoryItemRepository inventoryItemRepository,
                            StockMovementRepository stockMovementRepository,
                            MongoTemplate mongoTemplate) {
        this.inventoryItemRepository = inventoryItemRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.mongoTemplate = mongoTemplate;
    }

    /**
     * Creates an inventory item and records initial stock as a stock movement when positive.
     */
    @Transactional
    public InventoryItemResponse createItem(
            String ownerId, CreateInventoryItemRequest request) {
        validateRequiredText(request.name(), "Item name");
        validateRequiredText(request.unit(), "Unit");
        validateNonNegative(request.initialQuantity(), "Initial quantity");
        validateNonNegative(request.reorderLevel(), "Reorder level");
        validatePositive(request.price(), "Price");
        if (inventoryItemRepository.existsByOwnerIdAndName(ownerId, request.name())) {
            throw new DuplicateResourceException("Inventory item already exists: " + request.name());
        }

        InventoryItem item = new InventoryItem();
        item.setOwnerId(ownerId);
        item.setName(request.name());
        item.setUnit(request.unit());
        item.setQuantity(request.initialQuantity());
        item.setReorderLevel(request.reorderLevel());
        item.setPrice(scaleMoney(request.price()));
        InventoryItem saved = inventoryItemRepository.save(item);

        if (request.initialQuantity().compareTo(BigDecimal.ZERO) > 0) {
            saveMovement(ownerId, saved.getId(), request.initialQuantity(), "INITIAL_STOCK");
        }
        return InventoryItemResponse.from(saved);
    }

    @Transactional
    public InventoryItemResponse updateItem(
            String ownerId, String id, UpdateInventoryItemRequest request) {
        validateRequiredText(request.name(), "Item name");
        validateRequiredText(request.unit(), "Unit");
        validateNonNegative(request.reorderLevel(), "Reorder level");
        validatePositive(request.price(), "Price");

        InventoryItem item = findItem(id, ownerId);
        inventoryItemRepository.findByOwnerIdAndName(ownerId, request.name())
                .filter(other -> !other.getId().equals(id))
                .ifPresent(other -> {
                    throw new DuplicateResourceException(
                            "Inventory item already exists: " + request.name());
                });

        item.setName(request.name());
        item.setUnit(request.unit());
        item.setReorderLevel(request.reorderLevel());
        item.setPrice(scaleMoney(request.price()));
        return InventoryItemResponse.from(inventoryItemRepository.save(item));
    }

    @Transactional(readOnly = true)
    public InventoryItemResponse getById(String ownerId, String id) {
        return InventoryItemResponse.from(findItem(id, ownerId));
    }

    @Transactional(readOnly = true)
    public List<InventoryItemResponse> listAll(String ownerId) {
        return inventoryItemRepository.findAllByOwnerId(ownerId).stream()
                .map(InventoryItemResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<InventoryItemResponse> listLowStock(String ownerId) {
        return inventoryItemRepository.findAllByOwnerId(ownerId).stream()
                .filter(this::isLowStock)
                .map(InventoryItemResponse::from)
                .toList();
    }

    /**
     * Atomically increases stock and records a positive stock movement.
     */
    @Transactional
    public InventoryItemResponse addStock(
            String ownerId, String itemId, AddStockRequest request) {
        validatePositive(request.quantity(), "Quantity");
        validateRequiredText(request.reason(), "Reason");

        Update update = new Update()
                .inc("quantity", request.quantity())
                .set("updatedAt", Instant.now());
        if (request.boughtDate() != null) {
            update.set("boughtDate", request.boughtDate());
        }

        var result = mongoTemplate.updateFirst(
                Query.query(Criteria.where("_id").is(itemId)
                        .and("ownerId").is(ownerId)),
                update,
                InventoryItem.class);
        if (result.getMatchedCount() == 0) {
            throw new ResourceNotFoundException("Inventory item not found: " + itemId);
        }

        saveMovement(ownerId, itemId, request.quantity(), request.reason());
        return getById(ownerId, itemId);
    }

    /**
     * Atomically decreases stock and records a negative stock movement.
     */
    @Transactional
    public InventoryItemResponse removeStock(
            String ownerId, String itemId, RemoveStockRequest request) {
        validatePositive(request.quantity(), "Quantity");
        validateRequiredText(request.reason(), "Reason");

        InventoryItem item = findItem(itemId, ownerId);
        if (item.getQuantity().compareTo(request.quantity()) < 0) {
            throw new InsufficientStockException(
                    "Insufficient stock for item " + item.getName()
                            + ": available " + item.getQuantity()
                            + ", requested " + request.quantity());
        }

        Update update = new Update()
                .inc("quantity", request.quantity().negate())
                .set("updatedAt", Instant.now());

        var result = mongoTemplate.updateFirst(
                Query.query(Criteria.where("_id").is(itemId)
                        .and("ownerId").is(ownerId)
                        .and("quantity").gte(request.quantity())),
                update,
                InventoryItem.class);
        if (result.getMatchedCount() == 0) {
            throw new InsufficientStockException(
                    "Insufficient stock for item " + item.getName());
        }

        saveMovement(ownerId, itemId, request.quantity().negate(), request.reason());
        return getById(ownerId, itemId);
    }

    @Transactional(readOnly = true)
    public List<StockMovementResponse> getMovements(String ownerId, String itemId) {
        findItem(itemId, ownerId);
        return stockMovementRepository
                .findAllByOwnerIdAndItemIdOrderByCreatedAtDesc(ownerId, itemId).stream()
                .map(StockMovementResponse::from)
                .toList();
    }

    private InventoryItem findItem(String id, String ownerId) {
        return inventoryItemRepository.findByIdAndOwnerId(id, ownerId)
                .orElseThrow(() -> new ResourceNotFoundException("Inventory item not found: " + id));
    }

    private void saveMovement(
            String ownerId, String itemId, BigDecimal quantityChange, String reason) {
        StockMovement movement = new StockMovement();
        movement.setItemId(itemId);
        movement.setOwnerId(ownerId);
        movement.setQuantityChange(quantityChange);
        movement.setReason(reason);
        stockMovementRepository.save(movement);
    }

    private boolean isLowStock(InventoryItem item) {
        BigDecimal reorderLevel = item.getReorderLevel() == null
                ? BigDecimal.ZERO
                : item.getReorderLevel();
        return item.getQuantity().compareTo(reorderLevel) <= 0;
    }

    private void validateRequiredText(String value, String field) {
        if (value == null || value.isBlank()) {
            throw new InvalidRequestException(field + " is required");
        }
    }

    private void validateNonNegative(BigDecimal value, String field) {
        if (value == null || value.compareTo(BigDecimal.ZERO) < 0) {
            throw new InvalidRequestException(field + " must not be negative");
        }
    }

    private void validatePositive(BigDecimal value, String field) {
        if (value == null || value.compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidRequestException(field + " must be greater than zero");
        }
    }

    private BigDecimal scaleMoney(BigDecimal amount) {
        return amount.setScale(2, RoundingMode.HALF_UP);
    }
}
