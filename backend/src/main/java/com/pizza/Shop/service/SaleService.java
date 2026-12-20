package com.pizza.Shop.service;

import com.pizza.Shop.entity.Product;
import com.pizza.Shop.entity.Sale;
import com.pizza.Shop.entity.SaleItem;
import com.pizza.Shop.repositories.ProductRepository;
import com.pizza.Shop.repositories.SaleRepository;
import com.pizza.Shop.service.dto.CreateSaleRequest;
import com.pizza.Shop.service.dto.SaleResponse;
import com.pizza.Shop.service.exception.InvalidRequestException;
import com.pizza.Shop.service.exception.ResourceNotFoundException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SaleService {

    private final SaleRepository saleRepository;
    private final ProductRepository productRepository;

    public SaleService(SaleRepository saleRepository, ProductRepository productRepository) {
        this.saleRepository = saleRepository;
        this.productRepository = productRepository;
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

            BigDecimal unitPrice = scaleMoney(product.getPrice());
            SaleItem item = new SaleItem();
            item.setProductId(product.getId());
            item.setName(product.getName());
            item.setQuantity(line.quantity());
            item.setUnitPrice(unitPrice);
            items.add(item);

            totalAmount = totalAmount.add(
                    unitPrice.multiply(BigDecimal.valueOf(line.quantity())));
        }

        // TODO: deduct ingredient stock via InventoryService.removeStock once a product-ingredient (recipe) collection exists.
        Sale sale = new Sale();
        sale.setOwnerId(ownerId);
        sale.setPaymentMethod(request.paymentMethod());
        sale.setItems(items);
        sale.setTotalAmount(scaleMoney(totalAmount));
        return SaleResponse.from(saleRepository.save(sale));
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
