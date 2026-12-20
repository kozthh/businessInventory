package com.pizza.Shop.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.pizza.Shop.entity.User;
import com.pizza.Shop.repositories.UserRepository;
import com.pizza.Shop.service.dto.UpdateAccountRequest;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Test
    void registerTrimsUsernameAndStoresEncodedPassword() {
        when(userRepository.existsByUsername("new-user")).thenReturn(false);
        when(passwordEncoder.encode("password123")).thenReturn("encoded-password");

        UserService userService = new UserService(userRepository, passwordEncoder);
        assertThat(userService.register(" new-user ", "password123")).isEqualTo("new-user");

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        assertThat(userCaptor.getValue().getUsername()).isEqualTo("new-user");
        assertThat(userCaptor.getValue().getPasswordHash()).isEqualTo("encoded-password");
    }

    @Test
    void registerRejectsAnExistingUsername() {
        when(userRepository.existsByUsername("taken")).thenReturn(true);

        UserService userService = new UserService(userRepository, passwordEncoder);

        assertThatThrownBy(() -> userService.register("taken", "password123"))
                .isInstanceOfSatisfying(ResponseStatusException.class, exception ->
                        assertThat(exception.getStatusCode()).isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void registerRejectsPasswordsLongerThanBcryptLimit() {
        UserService userService = new UserService(userRepository, passwordEncoder);

        assertThatThrownBy(() -> userService.register("new-user", "a".repeat(73)))
                .isInstanceOfSatisfying(ResponseStatusException.class, exception ->
                        assertThat(exception.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void updateAccountChangesCredentialsAndInvalidatesPreviousTokens() {
        User user = new User();
        user.setId("stable-workspace-id");
        user.setUsername("old-user");
        user.setPasswordHash("old-hash");
        user.setTokenVersion(2);
        when(userRepository.findByUsername("old-user")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("current-password", "old-hash")).thenReturn(true);
        when(userRepository.existsByUsername("new-user")).thenReturn(false);
        when(passwordEncoder.encode("new-password")).thenReturn("new-hash");

        UserService userService = new UserService(userRepository, passwordEncoder);
        String username = userService.updateAccount(
                "old-user",
                new UpdateAccountRequest("current-password", "new-user", "new-password"));

        assertThat(username).isEqualTo("new-user");
        assertThat(user.getId()).isEqualTo("stable-workspace-id");
        assertThat(user.getPasswordHash()).isEqualTo("new-hash");
        assertThat(user.getTokenVersion()).isEqualTo(3);
        verify(userRepository).save(user);
    }

    @Test
    void updateAccountRequiresTheCurrentPassword() {
        User user = new User();
        user.setUsername("user");
        user.setPasswordHash("stored-hash");
        when(userRepository.findByUsername("user")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong-password", "stored-hash")).thenReturn(false);

        UserService userService = new UserService(userRepository, passwordEncoder);

        assertThatThrownBy(() -> userService.updateAccount(
                "user", new UpdateAccountRequest("wrong-password", "new-user", null)))
                .isInstanceOfSatisfying(ResponseStatusException.class, exception ->
                        assertThat(exception.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
    }
}
