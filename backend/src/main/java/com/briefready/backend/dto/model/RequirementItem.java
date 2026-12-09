package com.briefready.backend.dto.model;

public record RequirementItem(
        String id,
        String title,
        String description,
        RequirementCategory category,
        RequirementStatus status,
        String evidenceQuote,
        boolean evidenceVerified,
        String clarification,
        ConfidenceLevel confidence,
        double confidenceScore,
        Severity severity
) {
}
