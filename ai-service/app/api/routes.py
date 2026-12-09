import hmac
import logging

from fastapi import APIRouter, Depends, Header, HTTPException, status

from app.core.config import get_settings
from app.models.schemas import (
    AnalysisContent,
    AnalyzeRequest,
    RegenerateRequest,
    RegenerateResponse,
)
from app.services.gemini_service import GeminiAnalysisService, GeminiTimeoutError

logger = logging.getLogger(__name__)
router = APIRouter()
_ai_service = GeminiAnalysisService()


def verify_internal_access(
    x_ai_service_token: str | None = Header(default=None, alias="X-AI-Service-Token"),
) -> None:
    """Protect billable AI endpoints from unauthenticated public use.

    Local development remains convenient when no token is configured.
    Production fails closed if the shared token is missing or incorrect.
    """
    settings = get_settings()
    expected = settings.ai_service_shared_token

    if not expected:
        if settings.app_env.casefold() == "production":
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="AI service internal authentication is not configured.",
            )
        return

    if not x_ai_service_token or not hmac.compare_digest(x_ai_service_token, expected):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized AI service request.",
        )


def _provider_http_status(exc: Exception) -> int:
    """Map Google SDK errors to safe HTTP statuses without exposing internals."""
    code = getattr(exc, "status_code", None) or getattr(exc, "code", None)

    if "timeout" in type(exc).__name__.casefold():
        return status.HTTP_504_GATEWAY_TIMEOUT
    if code == 429:
        return status.HTTP_503_SERVICE_UNAVAILABLE
    if code == 503:
        return status.HTTP_503_SERVICE_UNAVAILABLE
    return status.HTTP_502_BAD_GATEWAY


def _provider_public_message(http_status: int) -> str:
    if http_status == status.HTTP_504_GATEWAY_TIMEOUT:
        return "Gemini took too long to complete this request. Please retry."
    if http_status == status.HTTP_503_SERVICE_UNAVAILABLE:
        return "Gemini is temporarily busy or the quota is unavailable. Please retry shortly."
    return "The AI provider could not complete the request. Check server configuration and retry."


@router.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "UP", "service": "briefready-ai-service"}


@router.get("/health/ready")
def readiness_check() -> dict[str, str | bool]:
    if not _ai_service.configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI service is running but GEMINI_API_KEY is not configured.",
        )
    return {"status": "READY", "provider": "gemini", "configured": True}


@router.post(
    "/internal/v1/analyze",
    response_model=AnalysisContent,
    dependencies=[Depends(verify_internal_access)],
)
def analyze(request: AnalyzeRequest) -> AnalysisContent:
    settings = get_settings()
    if len(request.projectRequest) > settings.max_request_chars:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Project request must not exceed {settings.max_request_chars} characters.",
        )
    if not _ai_service.configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Gemini is not configured. Add GEMINI_API_KEY to the AI service environment.",
        )

    try:
        return _ai_service.analyze(request.projectRequest)
    except GeminiTimeoutError as exc:
        logger.warning("Gemini analysis timed out.")
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="Gemini took too long to complete this request. Please retry.",
        ) from exc
    except (ValueError, TypeError) as exc:
        logger.exception("Gemini returned an invalid analysis payload.")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="The AI provider returned an invalid analysis. Please retry.",
        ) from exc
    except Exception as exc:
        upstream_status = _provider_http_status(exc)
        logger.warning(
            "Gemini analysis failed (exception_type=%s, provider_code=%s).",
            type(exc).__name__,
            getattr(exc, "status_code", None) or getattr(exc, "code", None),
        )
        raise HTTPException(
            status_code=upstream_status,
            detail=_provider_public_message(upstream_status),
        ) from exc


@router.post(
    "/internal/v1/sections/regenerate",
    response_model=RegenerateResponse,
    dependencies=[Depends(verify_internal_access)],
)
def regenerate_section(request: RegenerateRequest) -> RegenerateResponse:
    settings = get_settings()
    if len(request.originalRequest) > settings.max_request_chars:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Original request must not exceed {settings.max_request_chars} characters.",
        )
    if not _ai_service.configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Gemini is not configured. Add GEMINI_API_KEY to the AI service environment.",
        )

    try:
        return _ai_service.regenerate(request)
    except GeminiTimeoutError as exc:
        logger.warning("Gemini section regeneration timed out.")
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="Gemini took too long to regenerate this section. Please retry.",
        ) from exc
    except (ValueError, TypeError) as exc:
        logger.exception("Gemini returned an invalid regenerated section.")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="The AI provider returned an invalid section. Please retry.",
        ) from exc
    except Exception as exc:
        upstream_status = _provider_http_status(exc)
        logger.warning(
            "Gemini regeneration failed (exception_type=%s, provider_code=%s).",
            type(exc).__name__,
            getattr(exc, "status_code", None) or getattr(exc, "code", None),
        )
        raise HTTPException(
            status_code=upstream_status,
            detail=_provider_public_message(upstream_status),
        ) from exc
