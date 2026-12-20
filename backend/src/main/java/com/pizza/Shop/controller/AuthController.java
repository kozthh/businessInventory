package com.pizza.Shop.controller;

import com.pizza.Shop.security.JwtService;
import com.pizza.Shop.service.UserService;
import com.pizza.Shop.service.dto.AccountResponse;
import com.pizza.Shop.service.dto.AccountUpdateResponse;
import com.pizza.Shop.service.dto.LoginRequest;
import com.pizza.Shop.service.dto.LoginResponse;
import com.pizza.Shop.service.dto.RegisterRequest;
import com.pizza.Shop.service.dto.UpdateAccountRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserService userService;

    public AuthController(AuthenticationManager authenticationManager,
                          JwtService jwtService,
                          UserService userService) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.userService = userService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public LoginResponse register(@Valid @RequestBody RegisterRequest request) {
        String username = userService.register(request.username(), request.password());
        String token = jwtService.generateToken(username, userService.getTokenVersion(username));
        return new LoginResponse(username, token, "Bearer", jwtService.getExpirationMillis());
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            request.username(), request.password()));
        } catch (AuthenticationException ex) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Invalid username or password");
        }
        String username = authentication.getName();
        String token = jwtService.generateToken(username, userService.getTokenVersion(username));
        return new LoginResponse(username, token, "Bearer", jwtService.getExpirationMillis());
    }

    @GetMapping("/account")
    public AccountResponse getAccount(Authentication authentication) {
        return new AccountResponse(authentication.getName());
    }

    @PutMapping("/account")
    public AccountUpdateResponse updateAccount(
            Authentication authentication,
            @Valid @RequestBody UpdateAccountRequest request) {
        String username = userService.updateAccount(authentication.getName(), request);
        String token = jwtService.generateToken(username, userService.getTokenVersion(username));
        return new AccountUpdateResponse(
                username, token, "Bearer", jwtService.getExpirationMillis());
    }
}
