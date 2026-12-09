import re
from math import ceil
from uuid import uuid4

from app.models.schemas import (
    AnalysisContent,
    ConfidenceLevel,
    RequirementStatus,
)


def _new_id() -> str:
    return str(uuid4())


_STOP_WORDS = {
    "a", "an", "and", "the", "of", "for", "to", "with", "in", "on", "by",
    "is", "are", "be", "that", "this", "it", "their", "its", "as", "from",
    "requirement", "requirements", "feature", "features", "functionality",
    "integration", "experience", "solution", "system", "application", "app",
}
_TOKEN_ALIASES = {
    "site": "website",
    "web": "website",
    "ecommerce": "ecommerce",
    "dashboard": "panel",
    "console": "panel",
    "responsive": "mobile",
    "smartphone": "mobile",
    "cellphone": "mobile",
    "checkout": "payment",
}


def _meaningful_tokens(text: str) -> set[str]:
    tokens = re.findall(r"[a-z0-9]+", text.casefold().replace("e-commerce", "ecommerce"))
    return {
        _TOKEN_ALIASES.get(token, token)
        for token in tokens
        if token not in _STOP_WORDS and len(token) > 1
    }


def evidence_is_relevant(title: str, quote: str) -> bool:
    """Reject obviously unrelated quotes, not just quotes absent from the source.

    This lightweight lexical guard is intentionally conservative. The Java layer
    repeats source-substring validation. It is not a substitute for human review
    or semantic entailment verification.
    """
    title_tokens = _meaningful_tokens(title)
    quote_tokens = _meaningful_tokens(quote)
    if not title_tokens:
        return bool(quote.strip())
    overlap = title_tokens.intersection(quote_tokens)
    required_overlap = max(1, ceil(len(title_tokens) * 0.5))
    return len(overlap) >= required_overlap


def validate_and_normalize_evidence(
    content: AnalysisContent,
    original_request: str,
) -> AnalysisContent:
    """Enforce source-grounding rules before returning model output to Java.

    This is a first validation layer. The Spring Boot backend independently
    checks evidence again, so the LLM is never treated as the source of truth.
    """
    warnings = list(content.warnings)
    normalized_requirements = []
    known_requirement_ids: set[str] = set()

    for requirement in content.requirements:
        item = requirement.model_copy(deep=True)
        if not item.id:
            item.id = _new_id()

        if item.status == RequirementStatus.MISSING:
            item.evidenceQuote = None
            item.evidenceVerified = False
            if not item.clarification:
                item.clarification = "Please confirm this information with the client."
            item.confidence = ConfidenceLevel.LOW
            item.confidenceScore = 0.0
        elif (
            item.evidenceQuote
            and item.evidenceQuote in original_request
            and evidence_is_relevant(item.title, item.evidenceQuote)
        ):
            item.evidenceVerified = True
        else:
            # Never leave a model-generated unsupported claim as confirmed/unclear.
            item.status = RequirementStatus.MISSING
            item.evidenceQuote = None
            item.evidenceVerified = False
            item.clarification = (
                item.clarification
                or "The supplied evidence was absent or did not clearly support this item. Please confirm it with the client."
            )
            item.confidence = ConfidenceLevel.LOW
            item.confidenceScore = 0.0
            warnings.append(
                f"Requirement '{item.title}' was moved to MISSING because its evidence was not an exact source phrase."
            )

        known_requirement_ids.add(item.id)
        normalized_requirements.append(item)

    normalized_vague_terms = []
    for vague_term in content.vagueTerms:
        item = vague_term.model_copy(deep=True)
        if not item.id:
            item.id = _new_id()
        quote = item.evidenceQuote or item.term
        if quote and quote in original_request and item.term and item.term in original_request:
            item.evidenceQuote = quote
            normalized_vague_terms.append(item)
        else:
            warnings.append(
                f"Vague-term highlight '{item.term}' was removed because it could not be matched to the original request."
            )

    normalized_deliverables = []
    for deliverable in content.deliverables:
        item = deliverable.model_copy(deep=True)
        if not item.id:
            item.id = _new_id()
        if item.relatedRequirementId and item.relatedRequirementId not in known_requirement_ids:
            item.relatedRequirementId = None
        normalized_deliverables.append(item)

    normalized_questions = []
    for question in content.clientQuestions:
        item = question.model_copy(deep=True)
        if not item.id:
            item.id = _new_id()
        item.relatedRequirementIds = [
            requirement_id
            for requirement_id in item.relatedRequirementIds
            if requirement_id in known_requirement_ids
        ]
        normalized_questions.append(item)

    normalized_brief = content.projectBrief.model_copy(deep=True)
    # Prevent empty model guesses from masquerading as confirmed facts.
    if not normalized_brief.timeline.strip():
        normalized_brief.timeline = "To be confirmed"
    if not normalized_brief.budget.strip():
        normalized_brief.budget = "To be confirmed"

    return AnalysisContent(
        summary=content.summary,
        requirements=normalized_requirements,
        vagueTerms=normalized_vague_terms,
        projectBrief=normalized_brief,
        deliverables=normalized_deliverables,
        clientQuestions=normalized_questions,
        warnings=list(dict.fromkeys(warnings)),
    )
