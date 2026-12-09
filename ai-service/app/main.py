from fastapi import FastAPI

from app.api.routes import router
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    description="Source-grounded AI requirement analysis service for BriefReady.",
    version="1.0.0",
)

app.include_router(router)


# Health check for UptimeRobot and Render
@app.api_route("/health", methods=["GET", "HEAD"])
def health():
    return {
        "service": "BriefReady AI Service",
        "status": "UP"
    }


@app.get("/")
def root() -> dict[str, str]:
    return {
        "service": "BriefReady AI Service",
        "status": "UP",
        "docs": "/docs",
        "health": "/health"
    }
