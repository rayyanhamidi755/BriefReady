package com.briefready.backend.dto.model;

public record VagueTerm(
        String id,
        String term,
        String evidenceQuote,
        String explanation,
        String suggestedQuestion
) {
}
