package com.example.securedataproxy.dto;

import java.time.LocalDateTime;

public class ActivityResponse {

    private final String title;
    private final String description;
    private final LocalDateTime timestamp;

    public ActivityResponse(String title, String description, LocalDateTime timestamp) {
        this.title = title;
        this.description = description;
        this.timestamp = timestamp;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }
}
