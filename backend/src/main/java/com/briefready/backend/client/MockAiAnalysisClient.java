package com.briefready.backend.client;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

import com.briefready.backend.dto.ai.AiRegeneratedSection;
import com.briefready.backend.dto.model.AnalysisContent;
import com.briefready.backend.dto.model.ClientQuestion;
import com.briefready.backend.dto.model.ConfidenceLevel;
import com.briefready.backend.dto.model.DeliverableItem;
import com.briefready.backend.dto.model.DeliverableOrigin;
import com.briefready.backend.dto.model.Priority;
import com.briefready.backend.dto.model.ProjectBrief;
import com.briefready.backend.dto.model.RequirementCategory;
import com.briefready.backend.dto.model.RequirementItem;
import com.briefready.backend.dto.model.RequirementStatus;
import com.briefready.backend.dto.model.Severity;
import com.briefready.backend.dto.model.VagueTerm;
import com.briefready.backend.dto.request.RegenerateSectionRequest;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * Local-only deterministic analyser. It exists for API/UI integration while the real
 * FastAPI + LLM service is being developed. It must not be presented as live AI.
 */
@Component
@ConditionalOnProperty(prefix = "briefready.ai", name = "mode", havingValue = "mock")
public class MockAiAnalysisClient implements AiAnalysisClient {

    private static final List<String> VAGUE_TERMS = List.of(
            "modern", "quickly", "as soon as possible", "asap", "attractive",
            "simple", "fast", "affordable", "limited budget", "user-friendly"
    );

    public MockAiAnalysisClient() {
    }

    @Override
    public AnalysisContent analyze(String projectRequest) {
        List<RequirementItem> requirements = new ArrayList<>();
        List<VagueTerm> vagueTerms = new ArrayList<>();
        List<DeliverableItem> deliverables = new ArrayList<>();
        List<ClientQuestion> questions = new ArrayList<>();
        List<String> warnings = new ArrayList<>(List.of(
                "Demo mode is rule-based. Connect the Python AI service for real model analysis."
        ));

        addExplicitRequirement(projectRequest, requirements, deliverables,
                "website", "Website", RequirementCategory.DELIVERABLE);
        addExplicitRequirement(projectRequest, requirements, deliverables,
                "e-commerce", "E-commerce functionality", RequirementCategory.FEATURE);
        addExplicitRequirement(projectRequest, requirements, deliverables,
                "product listing", "Product listings", RequirementCategory.FEATURE);
        addExplicitRequirement(projectRequest, requirements, deliverables,
                "payment integration", "Payment integration", RequirementCategory.INTEGRATION);
        addExplicitRequirement(projectRequest, requirements, deliverables,
                "admin panel", "Admin panel", RequirementCategory.FEATURE);
        addExplicitRequirement(projectRequest, requirements, deliverables,
                "mobile-friendly", "Mobile-friendly experience", RequirementCategory.DESIGN);

        for (String candidate : VAGUE_TERMS) {
            findExactPhrase(projectRequest, candidate).ifPresent(quote -> {
                String question = clarificationFor(candidate);
                vagueTerms.add(new VagueTerm(
                        UUID.randomUUID().toString(), candidate, quote,
                        "This expression can be interpreted in different ways and needs a measurable definition.",
                        question
                ));
                requirements.add(new RequirementItem(
                        UUID.randomUUID().toString(),
                        "Clarify: " + candidate,
                        "The client used a vague expression that is not yet specific enough to implement confidently.",
                        RequirementCategory.OTHER,
                        RequirementStatus.UNCLEAR,
                        quote,
                        true,
                        question,
                        ConfidenceLevel.HIGH,
                        0.90,
                        Severity.MEDIUM
                ));
            });
        }

        addMissingIfNeeded(projectRequest, requirements, questions,
                "Specific delivery date", "No exact calendar delivery date was identified.",
                "What is the target delivery date?", RequirementCategory.TIMELINE, Severity.HIGH,
                Pattern.compile("\\b(20\\d{2}[-/]\\d{1,2}[-/]\\d{1,2}|\\d{1,2}\\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\s+20\\d{2})\\b", Pattern.CASE_INSENSITIVE)
        );

        boolean paymentMentioned = containsAny(projectRequest, "payment", "checkout", "transaction");
        if (paymentMentioned && !containsAny(projectRequest, "razorpay", "stripe", "paypal", "cashfree", "payu")) {
            addMissing(projectRequest, requirements, questions,
                    "Payment gateway provider", "Payment is mentioned, but no provider is named.",
                    "Which payment gateway should the application use?", RequirementCategory.INTEGRATION, Severity.HIGH);
        }

        if (!containsAny(projectRequest, "₹", "rs.", "inr", "budget of", "$")) {
            addMissing(projectRequest, requirements, questions,
                    "Exact project budget", "A numeric budget was not identified in the request.",
                    "What is the approved project budget or budget range?", RequirementCategory.BUDGET, Severity.MEDIUM);
        }

        List<String> confirmedScope = requirements.stream()
                .filter(item -> item.status() == RequirementStatus.CONFIRMED)
                .map(RequirementItem::title)
                .toList();
        List<String> toBeConfirmed = requirements.stream()
                .filter(item -> item.status() != RequirementStatus.CONFIRMED)
                .map(RequirementItem::title)
                .toList();

        ProjectBrief brief = new ProjectBrief(
                "Project brief — draft",
                "A preliminary brief generated from the supplied client request. Confirm unresolved items before estimating or starting development.",
                List.of("Agree on the project scope before implementation."),
                confirmedScope,
                toBeConfirmed,
                List.of(),
                "To be confirmed",
                "To be confirmed",
                List.of("Client content and asset responsibilities: To be confirmed", "Implementation responsibilities: To be agreed"),
                List.of("Each confirmed requirement is implemented and reviewed with the client.")
        );

        return new AnalysisContent(
                "Demo analysis generated from the supplied request. Review all classifications and confirm missing details with the client.",
                requirements,
                vagueTerms,
                brief,
                deliverables,
                questions,
                warnings
        );
    }

    @Override
    public AiRegeneratedSection regenerate(RegenerateSectionRequest request) {
        return new AiRegeneratedSection(
                request.currentContent(),
                "Demo mode does not regenerate with an LLM. The current section was returned unchanged. Connect the live FastAPI service to enable regeneration."
        );
    }

    @Override
    public String mode() {
        return "DEMO_RULE_BASED";
    }

    private void addExplicitRequirement(
            String source,
            List<RequirementItem> requirements,
            List<DeliverableItem> deliverables,
            String keyword,
            String title,
            RequirementCategory category) {
        findSentenceContaining(source, keyword).ifPresent(quote -> {
            String id = UUID.randomUUID().toString();
            requirements.add(new RequirementItem(
                    id, title, "Explicitly mentioned by the client.", category,
                    RequirementStatus.CONFIRMED, quote, true, null,
                    ConfidenceLevel.HIGH, 0.96, Severity.MEDIUM
            ));
            deliverables.add(new DeliverableItem(
                    UUID.randomUUID().toString(), title,
                    "Explicitly requested in the client message.", DeliverableOrigin.EXPLICIT,
                    Priority.MEDIUM, id
            ));
        });
    }

    private void addMissingIfNeeded(
            String source,
            List<RequirementItem> requirements,
            List<ClientQuestion> questions,
            String title,
            String description,
            String question,
            RequirementCategory category,
            Severity severity,
            Pattern datePattern) {
        if (!datePattern.matcher(source).find()) {
            addMissing(source, requirements, questions, title, description, question, category, severity);
        }
    }

    private void addMissing(
            String source,
            List<RequirementItem> requirements,
            List<ClientQuestion> questions,
            String title,
            String description,
            String question,
            RequirementCategory category,
            Severity severity) {
        String id = UUID.randomUUID().toString();
        requirements.add(new RequirementItem(
                id, title, description, category, RequirementStatus.MISSING,
                null, false, question, ConfidenceLevel.LOW, 0.0, severity
        ));
        questions.add(new ClientQuestion(
                UUID.randomUUID().toString(), question,
                severity == Severity.HIGH ? Priority.HIGH : Priority.MEDIUM,
                description, List.of(id)
        ));
    }

    private Optional<String> findSentenceContaining(String source, String keyword) {
        String[] sentences = source.split("(?<=[.!?\\n])\\s*");
        for (String sentence : sentences) {
            if (sentence.toLowerCase(Locale.ROOT).contains(keyword.toLowerCase(Locale.ROOT))) {
                return Optional.of(sentence.trim());
            }
        }
        return Optional.empty();
    }

    private Optional<String> findExactPhrase(String source, String phrase) {
        String lower = source.toLowerCase(Locale.ROOT);
        int index = lower.indexOf(phrase.toLowerCase(Locale.ROOT));
        if (index < 0) return Optional.empty();
        return Optional.of(source.substring(index, index + phrase.length()));
    }

    private boolean containsAny(String source, String... values) {
        String lower = source.toLowerCase(Locale.ROOT);
        for (String value : values) {
            if (lower.contains(value.toLowerCase(Locale.ROOT))) return true;
        }
        return false;
    }

    private String clarificationFor(String term) {
        return switch (term) {
            case "modern" -> "Which design style or reference best represents 'modern' for this project?";
            case "quickly", "as soon as possible", "asap" -> "What exact date should the project be delivered by?";
            case "attractive" -> "Can you share a visual reference or describe the preferred look?";
            case "simple" -> "Which features should be included, and which should be excluded?";
            case "fast" -> "What measurable performance target should the product meet?";
            case "affordable", "limited budget" -> "What is the approved budget or budget range?";
            default -> "What specific outcome do you expect from this expression?";
        };
    }
}
