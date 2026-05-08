package com.example.securedataproxy.dto;

import java.util.Set;

public class UserResponse {

    private final Long id;
    private final String username;
    private final String role;
    private final Set<String> permissions;

    public UserResponse(Long id, String username, String role, Set<String> permissions) {
        this.id = id;
        this.username = username;
        this.role = role;
        this.permissions = permissions;
    }

    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public String getRole() {
        return role;
    }

    public Set<String> getPermissions() {
        return permissions;
    }
}
