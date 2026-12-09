package com.briefready.backend.dto.response;

import java.time.Instant;

import com.briefready.backend.dto.model.AnalysisContent;

public record AnalysisResponse(
        String analysisId,
        Instant generatedAt,
        String analysisMode,
        String originalRequest,
        AnalysisContent analysis
) {
}
