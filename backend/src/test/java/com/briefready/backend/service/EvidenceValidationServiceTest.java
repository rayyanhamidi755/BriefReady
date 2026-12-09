package com.briefready.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import com.briefready.backend.dto.model.AnalysisContent;
import com.briefready.backend.dto.model.ConfidenceLevel;
import com.briefready.backend.dto.model.ProjectBrief;
import com.briefready.backend.dto.model.RequirementCategory;
import com.briefready.backend.dto.model.RequirementItem;
import com.briefready.backend.dto.model.RequirementStatus;
import com.briefready.backend.dto.model.Severity;
import com.briefready.backend.dto.model.VagueTerm;
import org.junit.jupiter.api.Test;

class EvidenceValidationServiceTest {

    private final EvidenceValidationService validator = new EvidenceValidationService();

    @Test
    void keepsConfirmedRequirementWhenEvidenceIsAnExactSourceSubstring() {
        String source = "The website needs a contact page.";
        RequirementItem item = new RequirementItem(
                "r1", "Contact page", "A contact page is required.",
                RequirementCategory.FEATURE, RequirementStatus.CONFIRMED,
                "contact page", false, null, ConfidenceLevel.HIGH, 0.95, Severity.MEDIUM
        );
        AnalysisContent input = content(List.of(item), List.of());

        AnalysisContent result = validator.validate(input, source);

        assertEquals(RequirementStatus.CONFIRMED, result.requirements().getFirst().status());
        assertTrue(result.requirements().getFirst().evidenceVerified());
    }

    @Test
    void downgradesUnsupportedConfirmedRequirementToMissing() {
        RequirementItem item = new RequirementItem(
                "r1", "WhatsApp integration", "Add WhatsApp integration.",
                RequirementCategory.INTEGRATION, RequirementStatus.CONFIRMED,
                "WhatsApp integration", false, null, ConfidenceLevel.HIGH, 0.99, Severity.HIGH
        );
        AnalysisContent input = content(List.of(item), List.of());

        AnalysisContent result = validator.validate(input, "The website needs a contact page.");

        assertEquals(RequirementStatus.MISSING, result.requirements().getFirst().status());
        assertFalse(result.requirements().getFirst().evidenceVerified());
        assertTrue(result.warnings().stream().anyMatch(warning -> warning.contains("downgraded to MISSING")));
    }

    @Test
    void removesVagueTermWhenItsEvidenceIsNotInTheSource() {
        VagueTerm term = new VagueTerm("v1", "modern", "make it modern", "Unclear style", "Which style?");
        AnalysisContent input = content(List.of(), List.of(term));

        AnalysisContent result = validator.validate(input, "Build a business website.");

        assertTrue(result.vagueTerms().isEmpty());
        assertTrue(result.warnings().stream().anyMatch(warning -> warning.contains("vague-term highlight was removed")));
    }

    private AnalysisContent content(List<RequirementItem> requirements, List<VagueTerm> vagueTerms) {
        return new AnalysisContent("Summary", requirements, vagueTerms, ProjectBrief.empty(),
                List.of(), List.of(), List.of());
    }
}
