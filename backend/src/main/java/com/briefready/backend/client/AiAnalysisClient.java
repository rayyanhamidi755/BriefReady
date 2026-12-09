package com.briefready.backend.client;

import com.briefready.backend.dto.ai.AiRegeneratedSection;
import com.briefready.backend.dto.model.AnalysisContent;
import com.briefready.backend.dto.request.RegenerateSectionRequest;

public interface AiAnalysisClient {

    AnalysisContent analyze(String projectRequest);

    AiRegeneratedSection regenerate(RegenerateSectionRequest request);

    String mode();
}
