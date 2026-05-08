package com.example.securedataproxy.controller;

import com.example.securedataproxy.dto.ProxyDataResponse;
import com.example.securedataproxy.service.ProxyDataService;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Validated
@RequestMapping("/api/proxy")
public class ProxyController {

    private final ProxyDataService proxyDataService;

    public ProxyController(ProxyDataService proxyDataService) {
        this.proxyDataService = proxyDataService;
    }

    @GetMapping("/data")
    public ProxyDataResponse getProxyData(
            @RequestParam
            @NotBlank(message = "clientRef is required")
            @Size(max = 50, message = "clientRef must not exceed 50 characters")
            @Pattern(regexp = "^[a-zA-Z0-9_-]+$", message = "clientRef may only contain letters, numbers, underscores, and hyphens")
            String clientRef,
            Authentication authentication) {
        return proxyDataService.fetchSecureData(
                clientRef,
                authentication.getName(),
                authentication.getAuthorities().stream().map(GrantedAuthority::getAuthority).collect(java.util.stream.Collectors.toSet())
        );
    }
}
