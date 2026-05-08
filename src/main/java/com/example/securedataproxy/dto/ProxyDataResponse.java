package com.example.securedataproxy.dto;

import java.time.LocalDateTime;

public class ProxyDataResponse {

    private final String clientRef;
    private final String classification;
    private final String payload;
    private final LocalDateTime lastUpdated;
    private final String requestedBy;

    public ProxyDataResponse(String clientRef, String classification, String payload, LocalDateTime lastUpdated, String requestedBy) {
        this.clientRef = clientRef;
        this.classification = classification;
        this.payload = payload;
        this.lastUpdated = lastUpdated;
        this.requestedBy = requestedBy;
    }

    public String getClientRef() {
        return clientRef;
    }

    public String getClassification() {
        return classification;
    }

    public String getPayload() {
        return payload;
    }

    public LocalDateTime getLastUpdated() {
        return lastUpdated;
    }

    public String getRequestedBy() {
        return requestedBy;
    }
}
