package com.pizza.Shop.service;

import com.pizza.Shop.entity.Product;
import com.pizza.Shop.entity.RecipeIngredient;
import com.pizza.Shop.entity.Sale;
import com.pizza.Shop.entity.SaleItem;
import com.pizza.Shop.repositories.ProductRepository;
import com.pizza.Shop.repositories.SaleRepository;
import com.pizza.Shop.service.dto.CreateSaleRequest;
import com.pizza.Shop.service.dto.InventoryItemResponse;
import com.pizza.Shop.service.dto.RemoveStockRequest;
import com.pizza.Shop.service.dto.SaleResponse;
import com.pizza.Shop.service.exception.InsufficientStockException;
import com.pizza.Shop.service.exception.InvalidRequestException;
import com.pizza.Shop.service.exception.ResourceNotFoundException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SaleService {

    private final SaleRepository saleRepository;
    private final ProductRepository productRepository;
    private final InventoryService inventoryService;

    public SaleService(
            SaleRepository saleRepository,
            ProductRepository productRepository,
            InventoryService inventoryService) {
        this.saleRepository = saleRepository;
        this.productRepository = productRepository;
        this.inventoryService = inventoryService;
    }

    /**
     * Records a sale using current database product names and prices.
     */
    @Transactional
    public SaleResponse recordSale(String ownerId, CreateSaleRequest request) {
        if (request.lines() == null || request.lines().isEmpty()) {
            throw new InvalidRequestException("Sale must contain at least one line");
        }

        List<SaleItem> items = new ArrayList<>();
        Map<String, BigDecimal> ingredientQuantities = new LinkedHashMap<>();
        BigDecimal totalAmount = BigDecimal.ZERO;

        for (com.pizza.Shop.service.dto.SaleLine line : request.lines()) {
            if (line == null || line.productId() == null || line.productId().isBlank()) {
                throw new InvalidRequestException("Product id is required for each sale line");
            }
            if (line.quantity() == null || line.quantity() <= 0) {
                throw new InvalidRequestException(
                        "Quantity must be greater than zero for product " + line.productId());
            }

            Product product = productRepository.findByIdAndOwnerId(
                            line.productId(), ownerId)
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Product not found: " + line.productId()));
            if (!product.isActive()) {
                throw new InvalidRequestException("Product is not active: " + product.getName());
            }
            if (product.getRecipe() == null || product.getRecipe().isEmpty()) {
                throw new InvalidRequestException(
                        "Product must have a recipe before it can be sold: " + product.getName());
            }

            BigDecimal unitPrice = scaleMoney(product.getPrice());
            SaleItem item = new SaleItem();
            item.setProductId(product.getId());
            item.setName(product.getName());
            item.setQuantity(line.quantity());
            item.setUnitPrice(unitPrice);
            items.add(item);

            totalAmount = totalAmount.add(
                    unitPrice.multiply(BigDecimal.valueOf(line.quantity())));

            for (RecipeIngredient ingredient : product.getRecipe()) {
                if (ingredient == null
                        || ingredient.inventoryItemId() == null
                        || ingredient.inventoryItemId().isBlank()
                        || ingredient.quantityPerProduct() == null
                        || ingredient.quantityPerProduct().compareTo(BigDecimal.ZERO) <= 0) {
                    throw new IllegalStateException(
                            "Product recipe is invalid: " + product.getName());
                }
                BigDecimal required = ingredient.quantityPerProduct()
                        .multiply(BigDecimal.valueOf(line.quantity()));
                ingredientQuantities.merge(
                        ingredient.inventoryItemId(), required, BigDecimal::add);
            }
        }

        for (Map.Entry<String, BigDecimal> entry : ingredientQuantities.entrySet()) {
            InventoryItemResponse ingredient = inventoryService.getById(ownerId, entry.getKey());
            if (ingredient.quantity().compareTo(entry.getValue()) < 0) {
                throw new InsufficientStockException(
                        "Insufficient stock for " + ingredient.name() + " (" + ingredient.unit()
                                + "): required " + entry.getValue()
                                + ", available " + ingredient.quantity());
            }
        }

        Sale sale = new Sale();
        sale.setOwnerId(ownerId);
        sale.setPaymentMethod(request.paymentMethod());
        sale.setItems(items);
        sale.setTotalAmount(scaleMoney(totalAmount));
        Sale saved = saleRepository.save(sale);
        for (Map.Entry<String, BigDecimal> entry : ingredientQuantities.entrySet()) {
            inventoryService.removeStock(
                    ownerId,
                    entry.getKey(),
                    new RemoveStockRequest(entry.getValue(), "Sale " + saved.getId()));
        }
        return SaleResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public SaleResponse getById(String ownerId, String id) {
        Sale sale = saleRepository.findByIdAndOwnerId(id, ownerId)
                .orElseThrow(() -> new ResourceNotFoundException("Sale not found: " + id));
        return SaleResponse.from(sale);
    }

    @Transactional(readOnly = true)
    public List<SaleResponse> listBetween(String ownerId, Instant from, Instant to) {
        if (from == null || to == null) {
            throw new InvalidRequestException("Both from and to timestamps are required");
        }
        if (from.isAfter(to)) {
            throw new InvalidRequestException("'from' must not be after 'to'");
        }
        return saleRepository.findAllByOwnerIdAndCreatedAtBetween(ownerId, from, to).stream()
                .map(SaleResponse::from)
                .toList();
    }

    private BigDecimal scaleMoney(BigDecimal amount) {
        return amount.setScale(2, RoundingMode.HALF_UP);
    }
}
