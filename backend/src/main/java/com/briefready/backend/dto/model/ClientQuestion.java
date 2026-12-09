package com.briefready.backend.dto.model;

import java.util.List;

public record ClientQuestion(
        String id,
        String question,
        Priority priority,
        String reason,
        List<String> relatedRequirementIds
) {
}
