package com.briefready.backend.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

import com.briefready.backend.dto.model.AnalysisContent;
import com.briefready.backend.dto.model.ConfidenceLevel;
import com.briefready.backend.dto.model.ProjectBrief;
import com.briefready.backend.dto.model.RequirementItem;
import com.briefready.backend.dto.model.RequirementStatus;
import com.briefready.backend.dto.model.Severity;
import com.briefready.backend.dto.model.VagueTerm;
import org.springframework.stereotype.Service;

/** Ensures AI claims labelled as source-backed can be traced to the original request. */
@Service
public class EvidenceValidationService {

    public AnalysisContent validate(AnalysisContent content, String originalRequest) {
        if (content == null) {
            throw new IllegalArgumentException("AI analysis content must not be null.");
        }

        List<String> warnings = new ArrayList<>(safeList(content.warnings()));
        List<RequirementItem> requirements = new ArrayList<>();

        for (RequirementItem item : safeList(content.requirements())) {
            if (item == null) continue;

            if (item.status() == RequirementStatus.MISSING) {
                requirements.add(copyAsMissing(item, item.clarification()));
                continue;
            }

            String quote = item.evidenceQuote();
            if (quote == null || quote.isBlank() || !originalRequest.contains(quote)) {
                warnings.add("Evidence validation: '" + safeTitle(item.title())
                        + "' was not supported by an exact quote and was downgraded to MISSING.");
                requirements.add(copyAsMissing(
                        item,
                        "The AI could not provide a verifiable source phrase. Confirm this item with the client."
                ));
                continue;
            }

            requirements.add(new RequirementItem(
                    item.id(), item.title(), item.description(), item.category(),
                    item.status(), quote, true, item.clarification(),
                    item.confidence() == null ? ConfidenceLevel.MEDIUM : item.confidence(),
                    clamp(item.confidenceScore()),
                    item.severity() == null ? Severity.MEDIUM : item.severity()
            ));
        }

        List<VagueTerm> vagueTerms = new ArrayList<>();
        for (VagueTerm term : safeList(content.vagueTerms())) {
            if (term == null) continue;
            String quote = term.evidenceQuote();
            if (quote != null && !quote.isBlank() && originalRequest.contains(quote)) {
                vagueTerms.add(term);
            } else {
                warnings.add("Evidence validation: a vague-term highlight was removed because its quote was not found in the original request.");
            }
        }

        return new AnalysisContent(
                content.summary(),
                List.copyOf(requirements),
                List.copyOf(vagueTerms),
                content.projectBrief() == null ? ProjectBrief.empty() : content.projectBrief(),
                safeList(content.deliverables()),
                safeList(content.clientQuestions()),
                List.copyOf(warnings)
        );
    }

    private RequirementItem copyAsMissing(RequirementItem item, String clarification) {
        return new RequirementItem(
                item.id(), item.title(), item.description(), item.category(),
                RequirementStatus.MISSING, null, false, clarification,
                ConfidenceLevel.LOW, 0.0,
                item.severity() == null ? Severity.HIGH : item.severity()
        );
    }

    private double clamp(double score) {
        if (Double.isNaN(score) || Double.isInfinite(score)) return 0.0;
        return Math.max(0.0, Math.min(1.0, score));
    }

    private String safeTitle(String title) {
        return title == null || title.isBlank() ? "untitled requirement" : title;
    }

    private <T> List<T> safeList(List<T> source) {
        if (source == null) return List.of();
        return source.stream().filter(Objects::nonNull).toList();
    }
}
