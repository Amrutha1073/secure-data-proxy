package com.example.securedataproxy.service;

import com.example.securedataproxy.dto.ActivityResponse;
import com.example.securedataproxy.dto.ChartPointResponse;
import com.example.securedataproxy.dto.DashboardSummaryResponse;
import com.example.securedataproxy.model.ProxyData;
import com.example.securedataproxy.model.Role;
import com.example.securedataproxy.model.User;
import com.example.securedataproxy.repository.ProxyDataRepository;
import com.example.securedataproxy.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class DashboardService {

    private static final Logger logger = LoggerFactory.getLogger(DashboardService.class);

    private final UserRepository userRepository;
    private final ProxyDataRepository proxyDataRepository;

    public DashboardService(UserRepository userRepository, ProxyDataRepository proxyDataRepository) {
        this.userRepository = userRepository;
        this.proxyDataRepository = proxyDataRepository;
    }

    @PreAuthorize("hasAuthority('PERM_DASHBOARD_VIEW')")
    public DashboardSummaryResponse getSummary(String username) {
        logger.info("Building dashboard summary for '{}'", username);

        List<User> users = userRepository.findAll();
        List<ProxyData> proxyData = proxyDataRepository.findAll();

        long adminUsers = users.stream().filter(user -> user.getRole() == Role.ADMIN).count();
        long standardUsers = users.stream().filter(user -> user.getRole() == Role.USER).count();

        Map<String, Long> roleDistribution = users.stream()
                .collect(Collectors.groupingBy(user -> user.getRole().name(), Collectors.counting()));

        Map<String, Long> classificationDistribution = proxyData.stream()
                .collect(Collectors.groupingBy(ProxyData::getClassification, Collectors.counting()));

        List<ActivityResponse> recentActivity = proxyData.stream()
                .sorted(Comparator.comparing(ProxyData::getLastUpdated).reversed())
                .limit(5)
                .map(item -> new ActivityResponse(
                        "Proxy data synced",
                        item.getClientRef() + " classified as " + item.getClassification(),
                        item.getLastUpdated()
                ))
                .toList();

        return new DashboardSummaryResponse(
                username,
                users.stream()
                        .filter(user -> user.getUsername().equals(username))
                        .findFirst()
                        .map(user -> user.getRole().name())
                        .orElse("USER"),
                users.size(),
                proxyData.size(),
                adminUsers,
                standardUsers,
                LocalDateTime.now(),
                toChartPoints(roleDistribution),
                toChartPoints(classificationDistribution),
                recentActivity
        );
    }

    private List<ChartPointResponse> toChartPoints(Map<String, Long> source) {
        return source.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .map(entry -> new ChartPointResponse(entry.getKey(), entry.getValue()))
                .toList();
    }
}
