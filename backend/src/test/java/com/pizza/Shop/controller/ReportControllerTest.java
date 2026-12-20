package com.pizza.Shop.controller;

import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.pizza.Shop.service.UserService;
import com.pizza.Shop.services.ReportService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;

@ExtendWith(MockitoExtension.class)
class ReportControllerTest {

    @Mock
    private ReportService reportService;

    @Mock
    private UserService userService;

    @Mock
    private Authentication authentication;

    private ReportController reportController;

    @BeforeEach
    void setUp() {
        reportController = new ReportController(reportService, userService);
    }

    @Test
    void reportEndpointsQuerySalesForTheAuthenticatedOwnersId() {
        when(authentication.getName()).thenReturn("owner-login");
        when(userService.getUserId("owner-login")).thenReturn("owner-database-id");

        reportController.salesPerDay(authentication, "2026-12-14", "2026-12-20");
        reportController.bestSellers(authentication, "2026-12-14", "2026-12-20", "5");

        verify(userService, times(2)).getUserId("owner-login");
        verify(reportService).salesPerDay("owner-database-id", "2026-12-14", "2026-12-20");
        verify(reportService).bestSellers("owner-database-id", "2026-12-14", "2026-12-20", "5");
    }
}
