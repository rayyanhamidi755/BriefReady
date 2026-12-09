from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Settings are loaded from environment variables or a local .env file."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "BriefReady AI Service"
    app_env: str = "development"
    gemini_api_key: str | None = None
    ai_service_shared_token: str | None = None
    gemini_model: str = "gemini-3.5-flash-lite"
    max_request_chars: int = Field(default=12_000, ge=100, le=50_000)
    gemini_timeout_seconds: int = Field(default=150, ge=10, le=240)


@lru_cache
def get_settings() -> Settings:
    return Settings()
