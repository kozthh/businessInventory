package com.pizza.Shop.controller;

import com.pizza.Shop.service.UserService;
import com.pizza.Shop.services.ReportService;
import com.pizza.Shop.services.dto.BestSellerRow;
import com.pizza.Shop.services.dto.SalesPerDayPoint;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;
    private final UserService userService;

    public ReportController(ReportService reportService, UserService userService) {
        this.reportService = reportService;
        this.userService = userService;
    }

    @GetMapping("/sales-per-day")
    public List<SalesPerDayPoint> salesPerDay(
            Authentication authentication,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to) {
        String ownerId = userService.getUserId(authentication.getName());
        return reportService.salesPerDay(ownerId, from, to);
    }

    @GetMapping("/best-sellers")
    public List<BestSellerRow> bestSellers(
            Authentication authentication,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) String limit) {
        String ownerId = userService.getUserId(authentication.getName());
        return reportService.bestSellers(ownerId, from, to, limit);
    }
}
