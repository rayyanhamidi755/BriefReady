package com.briefready.backend.service;

import java.time.Instant;
import java.util.UUID;

import com.briefready.backend.client.AiAnalysisClient;
import com.briefready.backend.dto.model.AnalysisContent;
import com.briefready.backend.dto.request.AnalyzeRequest;
import com.briefready.backend.dto.request.RegenerateSectionRequest;
import com.briefready.backend.dto.response.AnalysisResponse;
import com.briefready.backend.dto.response.RegeneratedSectionResponse;
import com.briefready.backend.dto.ai.AiRegeneratedSection;
import org.springframework.stereotype.Service;

@Service
public class AnalysisService {

    private final AiAnalysisClient aiAnalysisClient;
    private final EvidenceValidationService evidenceValidationService;

    public AnalysisService(
            AiAnalysisClient aiAnalysisClient,
            EvidenceValidationService evidenceValidationService) {
        this.aiAnalysisClient = aiAnalysisClient;
        this.evidenceValidationService = evidenceValidationService;
    }

    public AnalysisResponse analyze(AnalyzeRequest request) {
        String originalRequest = request.projectRequest();
        AnalysisContent aiContent = aiAnalysisClient.analyze(originalRequest);
        AnalysisContent safeContent = evidenceValidationService.validate(aiContent, originalRequest);

        return new AnalysisResponse(
                UUID.randomUUID().toString(),
                Instant.now(),
                aiAnalysisClient.mode(),
                originalRequest,
                safeContent
        );
    }

    public RegeneratedSectionResponse regenerate(RegenerateSectionRequest request) {
        AiRegeneratedSection regenerated = aiAnalysisClient.regenerate(request);
        return new RegeneratedSectionResponse(
                request.section(),
                regenerated.content(),
                regenerated.note(),
                aiAnalysisClient.mode(),
                Instant.now()
        );
    }
}
