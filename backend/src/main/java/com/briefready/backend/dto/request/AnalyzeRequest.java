package com.briefready.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AnalyzeRequest(
        @NotBlank(message = "Project request is required.")
        @Size(max = 12_000, message = "Project request must not exceed 12,000 characters.")
        String projectRequest
) {
}
