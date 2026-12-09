package com.briefready.backend.dto.ai;

import com.briefready.backend.dto.model.SectionKey;
import tools.jackson.databind.JsonNode;

public record AiRegenerateCommand(
        String originalRequest,
        SectionKey section,
        JsonNode currentContent,
        String additionalInstruction
) {
}
