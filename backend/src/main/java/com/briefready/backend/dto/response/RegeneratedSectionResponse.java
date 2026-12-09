package com.briefready.backend.dto.response;

import java.time.Instant;

import com.briefready.backend.dto.model.SectionKey;
import tools.jackson.databind.JsonNode;

public record RegeneratedSectionResponse(
        SectionKey section,
        JsonNode content,
        String note,
        String analysisMode,
        Instant generatedAt
) {
}
