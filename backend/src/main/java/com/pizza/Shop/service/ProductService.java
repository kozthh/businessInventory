package com.pizza.Shop.service;

import com.pizza.Shop.entity.Product;
import com.pizza.Shop.repositories.ProductRepository;
import com.pizza.Shop.service.dto.CreateProductRequest;
import com.pizza.Shop.service.dto.ProductResponse;
import com.pizza.Shop.service.dto.UpdateProductRequest;
import com.pizza.Shop.service.exception.InvalidRequestException;
import com.pizza.Shop.service.exception.ResourceNotFoundException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductService {

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @Transactional
    public ProductResponse create(String ownerId, CreateProductRequest request) {
        validateRequest(request.name(), request.price());
        Product product = new Product();
        product.setOwnerId(ownerId);
        product.setName(request.name());
        product.setPrice(scaleMoney(request.price()));
        product.setActive(true);
        return ProductResponse.from(productRepository.save(product));
    }

    @Transactional
    public ProductResponse update(
            String ownerId, String id, UpdateProductRequest request) {
        validateRequest(request.name(), request.price());
        Product product = findProduct(id, ownerId);
        product.setName(request.name());
        product.setPrice(scaleMoney(request.price()));
        return ProductResponse.from(productRepository.save(product));
    }

    @Transactional
    public ProductResponse setActive(String ownerId, String id, boolean active) {
        Product product = findProduct(id, ownerId);
        product.setActive(active);
        return ProductResponse.from(productRepository.save(product));
    }

    @Transactional(readOnly = true)
    public ProductResponse getById(String ownerId, String id) {
        return ProductResponse.from(findProduct(id, ownerId));
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> listActive(String ownerId) {
        return productRepository.findAllByOwnerIdAndActiveTrue(ownerId).stream()
                .map(ProductResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> listAll(String ownerId) {
        return productRepository.findAllByOwnerId(ownerId).stream()
                .map(ProductResponse::from)
                .toList();
    }

    private Product findProduct(String id, String ownerId) {
        return productRepository.findByIdAndOwnerId(id, ownerId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
    }

    private void validateRequest(String name, BigDecimal price) {
        if (name == null || name.isBlank()) {
            throw new InvalidRequestException("Product name is required");
        }
        if (price == null || price.compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidRequestException("Product price must be greater than zero");
        }
    }

    private BigDecimal scaleMoney(BigDecimal amount) {
        return amount.setScale(2, RoundingMode.HALF_UP);
    }
}
