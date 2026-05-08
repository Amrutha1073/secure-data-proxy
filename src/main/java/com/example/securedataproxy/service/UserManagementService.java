package com.example.securedataproxy.service;

import com.example.securedataproxy.model.Permission;
import com.example.securedataproxy.dto.UserRequest;
import com.example.securedataproxy.dto.UserResponse;
import com.example.securedataproxy.dto.UserUpdateRequest;
import com.example.securedataproxy.model.User;
import com.example.securedataproxy.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
public class UserManagementService {

    private static final Logger logger = LoggerFactory.getLogger(UserManagementService.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserManagementService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @PreAuthorize("hasAuthority('PERM_USER_MANAGE')")
    public List<UserResponse> getAllUsers() {
        logger.info("Fetching user catalog for admin dashboard");
        return userRepository.findAll().stream()
                .sorted(Comparator.comparing(User::getId))
                .map(this::toResponse)
                .toList();
    }

    @PreAuthorize("hasAuthority('PERM_USER_MANAGE')")
    public UserResponse createUser(UserRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new IllegalArgumentException("Username already exists");
        }

        User user = new User();
        user.setUsername(request.getUsername());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(request.getRole());
        user.setPermissions(resolvePermissions(request.getRole(), request.getPermissions()));
        User saved = userRepository.save(user);
        logger.info("Created user '{}' with role '{}'", saved.getUsername(), saved.getRole());
        return toResponse(saved);
    }

    @PreAuthorize("hasAuthority('PERM_USER_MANAGE')")
    public UserResponse updateUser(Long id, UserUpdateRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + id));

        if (userRepository.existsByUsernameAndIdNot(request.getUsername(), id)) {
            throw new IllegalArgumentException("Username already exists");
        }

        user.setUsername(request.getUsername());
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }
        user.setRole(request.getRole());
        user.setPermissions(resolvePermissions(request.getRole(), request.getPermissions()));

        User updated = userRepository.save(user);
        logger.info("Updated user '{}' with role '{}'", updated.getUsername(), updated.getRole());
        return toResponse(updated);
    }

    @PreAuthorize("hasAuthority('PERM_USER_MANAGE')")
    public void deleteUser(Long id, String requestedBy) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + id));

        if (user.getUsername().equals(requestedBy)) {
            throw new IllegalArgumentException("You cannot delete your own active account");
        }

        userRepository.delete(user);
        logger.info("Deleted user '{}' by admin '{}'", user.getUsername(), requestedBy);
    }

    private UserResponse toResponse(User user) {
        Set<String> permissions = user.getPermissions().stream()
                .map(Enum::name)
                .collect(java.util.stream.Collectors.toCollection(LinkedHashSet::new));
        return new UserResponse(user.getId(), user.getUsername(), user.getRole().name(), permissions);
    }

    private Set<Permission> resolvePermissions(com.example.securedataproxy.model.Role role, Set<Permission> requestedPermissions) {
        Set<Permission> permissions = requestedPermissions == null
                ? new LinkedHashSet<>()
                : new LinkedHashSet<>(requestedPermissions);
        permissions.add(Permission.DASHBOARD_VIEW);

        if (role == com.example.securedataproxy.model.Role.ADMIN) {
            permissions.add(Permission.USER_MANAGE);
            permissions.add(Permission.PROXY_READ);
            permissions.add(Permission.CONFIDENTIAL_READ);
        } else {
            permissions.remove(Permission.USER_MANAGE);
        }

        return permissions;
    }
}
