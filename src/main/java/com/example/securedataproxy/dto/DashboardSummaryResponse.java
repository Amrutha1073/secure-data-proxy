package com.example.securedataproxy.dto;

import java.time.LocalDateTime;
import java.util.List;

public class DashboardSummaryResponse {

    private final String username;
    private final String role;
    private final long totalUsers;
    private final long totalProxyRecords;
    private final long adminUsers;
    private final long standardUsers;
    private final LocalDateTime generatedAt;
    private final List<ChartPointResponse> roleDistribution;
    private final List<ChartPointResponse> classificationDistribution;
    private final List<ActivityResponse> recentActivity;

    public DashboardSummaryResponse(String username,
                                    String role,
                                    long totalUsers,
                                    long totalProxyRecords,
                                    long adminUsers,
                                    long standardUsers,
                                    LocalDateTime generatedAt,
                                    List<ChartPointResponse> roleDistribution,
                                    List<ChartPointResponse> classificationDistribution,
                                    List<ActivityResponse> recentActivity) {
        this.username = username;
        this.role = role;
        this.totalUsers = totalUsers;
        this.totalProxyRecords = totalProxyRecords;
        this.adminUsers = adminUsers;
        this.standardUsers = standardUsers;
        this.generatedAt = generatedAt;
        this.roleDistribution = roleDistribution;
        this.classificationDistribution = classificationDistribution;
        this.recentActivity = recentActivity;
    }

    public String getUsername() {
        return username;
    }

    public String getRole() {
        return role;
    }

    public long getTotalUsers() {
        return totalUsers;
    }

    public long getTotalProxyRecords() {
        return totalProxyRecords;
    }

    public long getAdminUsers() {
        return adminUsers;
    }

    public long getStandardUsers() {
        return standardUsers;
    }

    public LocalDateTime getGeneratedAt() {
        return generatedAt;
    }

    public List<ChartPointResponse> getRoleDistribution() {
        return roleDistribution;
    }

    public List<ChartPointResponse> getClassificationDistribution() {
        return classificationDistribution;
    }

    public List<ActivityResponse> getRecentActivity() {
        return recentActivity;
    }
}
