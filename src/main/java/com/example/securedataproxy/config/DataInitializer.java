package com.example.securedataproxy.config;

import com.example.securedataproxy.model.Permission;
import com.example.securedataproxy.model.ProxyData;
import com.example.securedataproxy.model.Role;
import com.example.securedataproxy.model.User;
import com.example.securedataproxy.repository.ProxyDataRepository;
import com.example.securedataproxy.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.EnumSet;
import java.time.LocalDateTime;

@Configuration
public class DataInitializer {

    private static final Logger logger = LoggerFactory.getLogger(DataInitializer.class);

    @Bean
    CommandLineRunner seedData(UserRepository userRepository,
                               ProxyDataRepository proxyDataRepository,
                               PasswordEncoder passwordEncoder) {
        return args -> {
            if (!userRepository.existsByUsername("admin")) {
                User admin = new User();
                admin.setUsername("admin");
                admin.setPassword(passwordEncoder.encode("Admin@123"));
                admin.setRole(Role.ADMIN);
                admin.setPermissions(EnumSet.of(
                        Permission.DASHBOARD_VIEW,
                        Permission.PROXY_READ,
                        Permission.CONFIDENTIAL_READ,
                        Permission.USER_MANAGE
                ));
                userRepository.save(admin);
                logger.info("Seeded default admin user");
            } else {
                userRepository.findByUsername("admin").ifPresent(existingAdmin -> {
                    if (existingAdmin.getPermissions() == null || existingAdmin.getPermissions().isEmpty()) {
                        existingAdmin.setPermissions(EnumSet.of(
                                Permission.DASHBOARD_VIEW,
                                Permission.PROXY_READ,
                                Permission.CONFIDENTIAL_READ,
                                Permission.USER_MANAGE
                        ));
                        userRepository.save(existingAdmin);
                        logger.info("Backfilled permissions for default admin user");
                    }
                });
            }

            if (!userRepository.existsByUsername("user")) {
                User user = new User();
                user.setUsername("user");
                user.setPassword(passwordEncoder.encode("User@123"));
                user.setRole(Role.USER);
                user.setPermissions(EnumSet.of(
                        Permission.DASHBOARD_VIEW,
                        Permission.PROXY_READ
                ));
                userRepository.save(user);
                logger.info("Seeded default standard user");
            } else {
                userRepository.findByUsername("user").ifPresent(existingUser -> {
                    if (existingUser.getPermissions() == null || existingUser.getPermissions().isEmpty()) {
                        existingUser.setPermissions(EnumSet.of(
                                Permission.DASHBOARD_VIEW,
                                Permission.PROXY_READ
                        ));
                        userRepository.save(existingUser);
                        logger.info("Backfilled permissions for default standard user");
                    }
                });
            }

            if (proxyDataRepository.findByClientRef("CLIENT_1001").isEmpty()) {
                proxyDataRepository.save(createProxyData(
                        "CLIENT_1001",
                        "CONFIDENTIAL",
                        "Encrypted finance dataset routed through secure proxy",
                        LocalDateTime.now().minusMinutes(4)
                ));
                proxyDataRepository.save(createProxyData(
                        "CLIENT_1002",
                        "INTERNAL",
                        "Operations telemetry bundle approved for authenticated access",
                        LocalDateTime.now().minusMinutes(18)
                ));
                proxyDataRepository.save(createProxyData(
                        "CLIENT_1003",
                        "RESTRICTED",
                        "Customer risk snapshot synchronized for monitored retrieval",
                        LocalDateTime.now().minusMinutes(32)
                ));
                proxyDataRepository.save(createProxyData(
                        "CLIENT_1004",
                        "CONFIDENTIAL",
                        "Compliance review package mirrored into proxy storage",
                        LocalDateTime.now().minusHours(2)
                ));
                logger.info("Seeded sample proxy data catalog");
            }
        };
    }

    private ProxyData createProxyData(String clientRef, String classification, String payload, LocalDateTime lastUpdated) {
        ProxyData proxyData = new ProxyData();
        proxyData.setClientRef(clientRef);
        proxyData.setClassification(classification);
        proxyData.setPayload(payload);
        proxyData.setLastUpdated(lastUpdated);
        return proxyData;
    }
}
