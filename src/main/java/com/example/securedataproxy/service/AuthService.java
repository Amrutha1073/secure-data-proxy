package com.example.securedataproxy.service;

import com.example.securedataproxy.dto.LoginRequest;
import com.example.securedataproxy.dto.LoginResponse;
import com.example.securedataproxy.model.User;
import com.example.securedataproxy.repository.UserRepository;
import com.example.securedataproxy.security.JwtService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import java.util.Set;
import java.util.stream.Collectors;

@Service
public class AuthService {

    private static final Logger logger = LoggerFactory.getLogger(AuthService.class);

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserRepository userRepository;

    public AuthService(AuthenticationManager authenticationManager, JwtService jwtService, UserRepository userRepository) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    public LoginResponse authenticate(LoginRequest request) {
        logger.info("Authentication attempt for username '{}'", request.getUsername());
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword())
            );
            UserDetails principal = (UserDetails) authentication.getPrincipal();
            User user = userRepository.findByUsername(principal.getUsername())
                    .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));

            String token = jwtService.generateToken(principal);
            Set<String> permissions = user.getPermissions().stream()
                    .map(Enum::name)
                    .collect(Collectors.toSet());
            logger.info("Authentication successful for username '{}'", request.getUsername());
            return new LoginResponse(token, "Bearer", user.getUsername(), user.getRole().name(), permissions);
        } catch (BadCredentialsException ex) {
            logger.warn("Authentication failed for username '{}'", request.getUsername());
            throw ex;
        }
    }
}
