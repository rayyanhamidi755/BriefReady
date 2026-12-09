package com.briefready.backend.dto.model;

import java.util.List;

public record AnalysisContent(
        String summary,
        List<RequirementItem> requirements,
        List<VagueTerm> vagueTerms,
        ProjectBrief projectBrief,
        List<DeliverableItem> deliverables,
        List<ClientQuestion> clientQuestions,
        List<String> warnings
) {
}
