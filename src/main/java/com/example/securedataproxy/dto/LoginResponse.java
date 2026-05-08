package com.example.securedataproxy.dto;

import java.util.Set;

public class LoginResponse {

    private final String token;
    private final String tokenType;
    private final String username;
    private final String role;
    private final Set<String> permissions;

    public LoginResponse(String token, String tokenType, String username, String role, Set<String> permissions) {
        this.token = token;
        this.tokenType = tokenType;
        this.username = username;
        this.role = role;
        this.permissions = permissions;
    }

    public String getToken() {
        return token;
    }

    public String getTokenType() {
        return tokenType;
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
