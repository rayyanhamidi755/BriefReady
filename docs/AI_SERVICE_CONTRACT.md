# BriefReady ↔ Python FastAPI Contract

The Java service expects the Python service to run at `AI_SERVICE_BASE_URL` (default `http://localhost:8000`). The Python service must return JSON matching the DTOs below. Use the exact enum values shown; enum values are case-sensitive.

## 1. Analyse a request

**Internal endpoint:** `POST /internal/v1/analyze`

Request:

```json
{
  "projectRequest": "I want a modern e-commerce website. It needs product listings and payment integration."
}
```

Response:

```json
{
  "summary": "The client requests an e-commerce website with product listings and payment integration.",
  "requirements": [
    {
      "id": "req-001",
      "title": "E-commerce website",
      "description": "Build an e-commerce website.",
      "category": "DELIVERABLE",
      "status": "CONFIRMED",
      "evidenceQuote": "modern e-commerce website",
      "evidenceVerified": false,
      "clarification": null,
      "confidence": "HIGH",
      "confidenceScore": 0.97,
      "severity": "MEDIUM"
    },
    {
      "id": "req-002",
      "title": "Exact delivery date",
      "description": "No target date was supplied.",
      "category": "TIMELINE",
      "status": "MISSING",
      "evidenceQuote": null,
      "evidenceVerified": false,
      "clarification": "What is the target delivery date?",
      "confidence": "LOW",
      "confidenceScore": 0.0,
      "severity": "HIGH"
    }
  ],
  "vagueTerms": [
    {
      "id": "vague-001",
      "term": "modern",
      "evidenceQuote": "modern",
      "explanation": "The preferred design language is not defined.",
      "suggestedQuestion": "Can you share a design reference or preferred style?"
    }
  ],
  "projectBrief": {
    "projectTitle": "E-commerce website",
    "overview": "Draft overview based on the original request.",
    "objectives": ["Sell products online"],
    "confirmedScope": ["E-commerce website", "Product listings", "Payment integration"],
    "toBeConfirmed": ["Exact delivery date", "Payment gateway provider"],
    "constraints": [],
    "timeline": "To be confirmed",
    "budget": "To be confirmed",
    "responsibilities": ["Content ownership: To be confirmed"],
    "acceptanceCriteria": []
  },
  "deliverables": [
    {
      "id": "del-001",
      "title": "Product listing experience",
      "description": "Display products to visitors.",
      "origin": "EXPLICIT",
      "priority": "MEDIUM",
      "relatedRequirementId": "req-001"
    }
  ],
  "clientQuestions": [
    {
      "id": "q-001",
      "question": "Which payment gateway should be used?",
      "priority": "HIGH",
      "reason": "The request mentions payment integration but does not name a provider.",
      "relatedRequirementIds": ["req-002"]
    }
  ],
  "warnings": []
}
```

### Allowed enum values

- `RequirementCategory`: `DELIVERABLE`, `FEATURE`, `DESIGN`, `INTEGRATION`, `CONTENT`, `PERFORMANCE`, `SECURITY`, `CONSTRAINT`, `TIMELINE`, `BUDGET`, `RESPONSIBILITY`, `OTHER`
- `RequirementStatus`: `CONFIRMED`, `UNCLEAR`, `MISSING`
- `ConfidenceLevel`: `HIGH`, `MEDIUM`, `LOW`
- `Severity`: `CRITICAL`, `HIGH`, `MEDIUM`, `LOW`
- `Priority`: `HIGH`, `MEDIUM`, `LOW`
- `DeliverableOrigin`: `EXPLICIT`, `SUGGESTED`

## 2. Evidence rules — critical

1. `evidenceQuote` for `CONFIRMED` and `UNCLEAR` requirements must be copied verbatim from `projectRequest`.
2. `MISSING` requirements must have `evidenceQuote: null` and `evidenceVerified: false`.
3. Vague-term `evidenceQuote` values must be exact substrings of the original request.
4. Do not infer an exact date, budget, page count, integration provider, responsibility, or feature that the client did not state.
5. Mark recommendations as `SUGGESTED`; do not present them as explicit deliverables.
6. Keep confidence scores between `0.0` and `1.0`.
7. Return unresolved brief fields as `To be confirmed` or an empty list, not guessed values.

The Java backend independently checks the evidence quotes. An unsupported confirmed/unclear requirement is downgraded to `MISSING`; an unsupported vague-term highlight is removed and a warning is added.

## 3. Regenerate one section

**Internal endpoint:** `POST /internal/v1/sections/regenerate`

Request:

```json
{
  "originalRequest": "I want a modern e-commerce website.",
  "section": "CLIENT_QUESTIONS",
  "currentContent": [
    { "question": "Which payment gateway should be used?", "priority": "HIGH" }
  ],
  "additionalInstruction": "Make each question concise."
}
```

Response:

```json
{
  "content": [
    { "question": "Which payment gateway do you prefer?", "priority": "HIGH" }
  ],
  "note": "Client questions regenerated."
}
```

Supported sections: `PROJECT_BRIEF`, `DELIVERABLES`, `CLIENT_QUESTIONS`, `VAGUE_TERMS`.

## 4. Python service responsibilities

- Validate and limit input length.
- Use structured output / Pydantic models rather than free-form prose.
- Preserve source evidence exactly.
- Never invent requirements.
- Keep API-provider keys in environment variables on the Python service only.
- Return clear non-2xx HTTP responses on provider errors; do not leak API keys or stack traces.
