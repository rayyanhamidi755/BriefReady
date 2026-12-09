package com.briefready.backend.dto.ai;

import tools.jackson.databind.JsonNode;

public record AiRegeneratedSection(JsonNode content, String note) {
}
