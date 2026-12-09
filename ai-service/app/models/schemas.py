from enum import Enum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=False)


class RequirementCategory(str, Enum):
    DELIVERABLE = "DELIVERABLE"
    FEATURE = "FEATURE"
    DESIGN = "DESIGN"
    INTEGRATION = "INTEGRATION"
    CONTENT = "CONTENT"
    PERFORMANCE = "PERFORMANCE"
    SECURITY = "SECURITY"
    CONSTRAINT = "CONSTRAINT"
    TIMELINE = "TIMELINE"
    BUDGET = "BUDGET"
    RESPONSIBILITY = "RESPONSIBILITY"
    OTHER = "OTHER"


class RequirementStatus(str, Enum):
    CONFIRMED = "CONFIRMED"
    UNCLEAR = "UNCLEAR"
    MISSING = "MISSING"


class ConfidenceLevel(str, Enum):
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"


class Severity(str, Enum):
    CRITICAL = "CRITICAL"
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"


class Priority(str, Enum):
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"


class DeliverableOrigin(str, Enum):
    EXPLICIT = "EXPLICIT"
    SUGGESTED = "SUGGESTED"


class SectionKey(str, Enum):
    PROJECT_BRIEF = "PROJECT_BRIEF"
    DELIVERABLES = "DELIVERABLES"
    CLIENT_QUESTIONS = "CLIENT_QUESTIONS"
    VAGUE_TERMS = "VAGUE_TERMS"


class AnalyzeRequest(StrictModel):
    projectRequest: str = Field(min_length=1, max_length=12_000)

    @field_validator("projectRequest")
    @classmethod
    def request_must_not_be_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Project request is required.")
        return value


class RequirementItem(StrictModel):
    id: str = ""
    title: str
    description: str
    category: RequirementCategory
    status: RequirementStatus
    evidenceQuote: str | None = None
    evidenceVerified: bool = False
    clarification: str | None = None
    confidence: ConfidenceLevel
    confidenceScore: float = Field(ge=0.0, le=1.0)
    severity: Severity


class VagueTerm(StrictModel):
    id: str = ""
    term: str
    evidenceQuote: str
    explanation: str
    suggestedQuestion: str


class ProjectBrief(StrictModel):
    projectTitle: str
    overview: str
    objectives: list[str] = Field(default_factory=list)
    confirmedScope: list[str] = Field(default_factory=list)
    toBeConfirmed: list[str] = Field(default_factory=list)
    constraints: list[str] = Field(default_factory=list)
    timeline: str = "To be confirmed"
    budget: str = "To be confirmed"
    responsibilities: list[str] = Field(default_factory=list)
    acceptanceCriteria: list[str] = Field(default_factory=list)


class DeliverableItem(StrictModel):
    id: str = ""
    title: str
    description: str
    origin: DeliverableOrigin
    priority: Priority
    relatedRequirementId: str | None = None


class ClientQuestion(StrictModel):
    id: str = ""
    question: str
    priority: Priority
    reason: str
    relatedRequirementIds: list[str] = Field(default_factory=list)


class AnalysisContent(StrictModel):
    summary: str
    requirements: list[RequirementItem] = Field(default_factory=list)
    vagueTerms: list[VagueTerm] = Field(default_factory=list)
    projectBrief: ProjectBrief
    deliverables: list[DeliverableItem] = Field(default_factory=list)
    clientQuestions: list[ClientQuestion] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class RegenerateRequest(StrictModel):
    originalRequest: str = Field(min_length=1, max_length=12_000)
    section: SectionKey
    currentContent: Any
    additionalInstruction: str | None = Field(default=None, max_length=2_000)

    @field_validator("originalRequest")
    @classmethod
    def original_request_must_not_be_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Original request is required.")
        return value


class RegenerateResponse(StrictModel):
    content: Any
    note: str
