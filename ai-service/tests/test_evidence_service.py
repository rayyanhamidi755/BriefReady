from app.models.schemas import (
    AnalysisContent,
    ClientQuestion,
    ConfidenceLevel,
    DeliverableItem,
    DeliverableOrigin,
    Priority,
    ProjectBrief,
    RequirementCategory,
    RequirementItem,
    RequirementStatus,
    Severity,
    VagueTerm,
)
from app.services.evidence_service import validate_and_normalize_evidence


def sample_content() -> AnalysisContent:
    return AnalysisContent(
        summary="A small e-commerce website.",
        requirements=[
            RequirementItem(
                id="req-1",
                title="E-commerce website",
                description="The client requested an e-commerce website.",
                category=RequirementCategory.DELIVERABLE,
                status=RequirementStatus.CONFIRMED,
                evidenceQuote="e-commerce website",
                evidenceVerified=False,
                clarification=None,
                confidence=ConfidenceLevel.HIGH,
                confidenceScore=0.96,
                severity=Severity.MEDIUM,
            ),
            RequirementItem(
                id="req-2",
                title="WhatsApp integration",
                description="Model inferred a WhatsApp integration.",
                category=RequirementCategory.INTEGRATION,
                status=RequirementStatus.CONFIRMED,
                evidenceQuote="e-commerce website",
                evidenceVerified=False,
                clarification=None,
                confidence=ConfidenceLevel.HIGH,
                confidenceScore=0.9,
                severity=Severity.MEDIUM,
            ),
        ],
        vagueTerms=[
            VagueTerm(
                id="vague-1",
                term="modern",
                evidenceQuote="modern",
                explanation="The design style is not specific.",
                suggestedQuestion="What style do you prefer?",
            ),
            VagueTerm(
                id="vague-2",
                term="luxury",
                evidenceQuote="luxury",
                explanation="Not present in the request.",
                suggestedQuestion="What does luxury mean?",
            ),
        ],
        projectBrief=ProjectBrief(
            projectTitle="E-commerce website",
            overview="A draft.",
            objectives=["Sell products online"],
            confirmedScope=["E-commerce website"],
            toBeConfirmed=["Delivery date"],
            constraints=[],
            timeline="",
            budget="To be confirmed",
            responsibilities=[],
            acceptanceCriteria=[],
        ),
        deliverables=[
            DeliverableItem(
                id="del-1",
                title="E-commerce website",
                description="Build the website.",
                origin=DeliverableOrigin.EXPLICIT,
                priority=Priority.MEDIUM,
                relatedRequirementId="req-1",
            )
        ],
        clientQuestions=[
            ClientQuestion(
                id="q-1",
                question="What is the delivery date?",
                priority=Priority.HIGH,
                reason="No date was stated.",
                relatedRequirementIds=["req-1", "not-real"],
            )
        ],
        warnings=[],
    )


def test_unsupported_confirmed_requirement_is_downgraded():
    result = validate_and_normalize_evidence(
        sample_content(), "I need a modern e-commerce website."
    )
    unsupported = next(item for item in result.requirements if item.title == "WhatsApp integration")
    assert unsupported.status == RequirementStatus.MISSING
    assert unsupported.evidenceQuote is None
    assert unsupported.evidenceVerified is False
    assert unsupported.confidence == ConfidenceLevel.LOW
    assert unsupported.confidenceScore == 0.0


def test_supported_evidence_is_verified_and_invalid_vague_term_removed():
    result = validate_and_normalize_evidence(
        sample_content(), "I need a modern e-commerce website."
    )
    website = next(item for item in result.requirements if item.title == "E-commerce website")
    assert website.evidenceVerified is True
    assert [item.term for item in result.vagueTerms] == ["modern"]


def test_related_ids_and_empty_timeline_are_normalized():
    result = validate_and_normalize_evidence(
        sample_content(), "I need a modern e-commerce website."
    )
    assert result.clientQuestions[0].relatedRequirementIds == ["req-1"]
    assert result.projectBrief.timeline == "To be confirmed"
