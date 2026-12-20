package com.pizza.Shop.controller;

import com.pizza.Shop.service.ProductService;
import com.pizza.Shop.service.UserService;
import com.pizza.Shop.service.dto.CreateProductRequest;
import com.pizza.Shop.service.dto.ProductResponse;
import com.pizza.Shop.service.dto.UpdateProductRequest;
import com.pizza.Shop.service.dto.UpdateProductRecipeRequest;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService productService;
    private final UserService userService;

    public ProductController(ProductService productService, UserService userService) {
        this.productService = productService;
        this.userService = userService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProductResponse create(Authentication authentication,
                                  @Valid @RequestBody CreateProductRequest request) {
        return productService.create(userService.getUserId(authentication.getName()), request);
    }

    @PutMapping("/{id}")
    public ProductResponse update(Authentication authentication,
                                  @PathVariable String id,
                                  @Valid @RequestBody UpdateProductRequest request) {
        return productService.update(userService.getUserId(authentication.getName()), id, request);
    }

    @PutMapping("/{id}/active")
    public ProductResponse setActive(Authentication authentication,
                                     @PathVariable String id,
                                     @RequestParam boolean active) {
        return productService.setActive(
                userService.getUserId(authentication.getName()), id, active);
    }

    @PutMapping("/{id}/recipe")
    public ProductResponse updateRecipe(
            Authentication authentication,
            @PathVariable String id,
            @Valid @RequestBody UpdateProductRecipeRequest request) {
        return productService.updateRecipe(
                userService.getUserId(authentication.getName()), id, request);
    }

    @GetMapping("/{id}")
    public ProductResponse getById(Authentication authentication, @PathVariable String id) {
        return productService.getById(userService.getUserId(authentication.getName()), id);
    }

    @GetMapping
    public List<ProductResponse> listAll(Authentication authentication) {
        return productService.listAll(userService.getUserId(authentication.getName()));
    }

    @GetMapping("/active")
    public List<ProductResponse> listActive(Authentication authentication) {
        return productService.listActive(userService.getUserId(authentication.getName()));
    }
}
