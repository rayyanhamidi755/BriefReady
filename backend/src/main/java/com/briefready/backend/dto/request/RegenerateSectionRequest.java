package com.briefready.backend.dto.request;

import com.briefready.backend.dto.model.SectionKey;
import tools.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RegenerateSectionRequest(
        @NotBlank(message = "Original request is required.")
        @Size(max = 12_000, message = "Original request must not exceed 12,000 characters.")
        String originalRequest,

        @NotNull(message = "Section is required.")
        SectionKey section,

        @NotNull(message = "Current section content is required.")
        JsonNode currentContent,

        @Size(max = 2_000, message = "Additional instruction must not exceed 2,000 characters.")
        String additionalInstruction
) {
}
