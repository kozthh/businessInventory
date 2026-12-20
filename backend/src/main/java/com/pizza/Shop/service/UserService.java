package com.pizza.Shop.service;

import com.pizza.Shop.entity.User;
import com.pizza.Shop.repositories.UserRepository;
import com.pizza.Shop.service.exception.ResourceNotFoundException;
import com.pizza.Shop.service.dto.UpdateAccountRequest;
import java.nio.charset.StandardCharsets;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    /**
     * Creates the single owner account if it does not already exist.
     */
    @Transactional
    public void createOwnerIfAbsent(String username, String rawPassword) {
        if (userRepository.existsByUsername(username)) {
            return;
        }
        User user = new User();
        user.setUsername(username);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        userRepository.save(user);
    }

    @Transactional
    public String register(String username, String rawPassword) {
        String normalizedUsername = username.trim();
        if (rawPassword.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Password must be no more than 72 UTF-8 bytes");
        }
        if (userRepository.existsByUsername(normalizedUsername)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username is already taken");
        }

        User user = new User();
        user.setUsername(normalizedUsername);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        try {
            userRepository.save(user);
        } catch (DuplicateKeyException exception) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Username is already taken", exception);
        }
        return normalizedUsername;
    }

    @Transactional
    public String updateAccount(String currentUsername, UpdateAccountRequest request) {
        User user = findByUsername(currentUsername);
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }

        String updatedUsername = request.username() == null
                ? user.getUsername()
                : request.username().trim();
        boolean usernameChanged = !updatedUsername.equals(user.getUsername());
        boolean passwordChanged = request.newPassword() != null;
        if (!usernameChanged && !passwordChanged) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Enter a new username or password");
        }
        if (passwordChanged
                && request.newPassword().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Password must be no more than 72 UTF-8 bytes");
        }
        if (usernameChanged && userRepository.existsByUsername(updatedUsername)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username is already taken");
        }

        user.setUsername(updatedUsername);
        if (passwordChanged) {
            user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        }
        user.setTokenVersion(user.getTokenVersion() + 1);
        try {
            userRepository.save(user);
        } catch (DuplicateKeyException exception) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Username is already taken", exception);
        }
        return updatedUsername;
    }

    @Transactional(readOnly = true)
    public long getTokenVersion(String username) {
        return findByUsername(username).getTokenVersion();
    }

    @Transactional(readOnly = true)
    public String getUserId(String username) {
        return findByUsername(username).getId();
    }

    @Transactional(readOnly = true)
    public User findByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
    }
}
