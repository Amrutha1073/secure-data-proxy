package com.example.securedataproxy.dto;

public class ChartPointResponse {

    private final String label;
    private final long value;

    public ChartPointResponse(String label, long value) {
        this.label = label;
        this.value = value;
    }

    public String getLabel() {
        return label;
    }

    public long getValue() {
        return value;
    }
}
