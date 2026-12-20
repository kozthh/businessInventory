package com.pizza.Shop.controller;

import com.pizza.Shop.service.SaleService;
import com.pizza.Shop.service.UserService;
import com.pizza.Shop.service.dto.CreateSaleRequest;
import com.pizza.Shop.service.dto.SaleResponse;
import jakarta.validation.Valid;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/sales")
public class SaleController {

    private final SaleService saleService;
    private final UserService userService;

    public SaleController(SaleService saleService, UserService userService) {
        this.saleService = saleService;
        this.userService = userService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SaleResponse recordSale(Authentication authentication,
                                   @Valid @RequestBody CreateSaleRequest request) {
        return saleService.recordSale(userService.getUserId(authentication.getName()), request);
    }

    @GetMapping("/{id}")
    public SaleResponse getById(Authentication authentication, @PathVariable String id) {
        return saleService.getById(userService.getUserId(authentication.getName()), id);
    }

    @GetMapping
    public List<SaleResponse> listBetween(Authentication authentication,
                                          @RequestParam Instant from,
                                          @RequestParam Instant to) {
        return saleService.listBetween(
                userService.getUserId(authentication.getName()), from, to);
    }
}
