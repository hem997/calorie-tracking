from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "postgresql+asyncpg://calorie_user:calorie_pass@localhost:5432/calorie_tracking"
    DATABASE_URL_SYNC: str = "postgresql://calorie_user:calorie_pass@localhost:5432/calorie_tracking"

    # Anthropic
    ANTHROPIC_API_KEY: str = ""

    # Auth
    SECRET_KEY: str = "changeme-super-secret-key-for-jwt"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 10080  # 7 days

    # App
    APP_NAME: str = "NutriAI - AI Calorie Tracker"
    DEBUG: bool = False
    CORS_ORIGINS: list[str] = ["http://localhost:3000", "http://localhost:5173"]

    # Mobile Integration
    APPLE_HEALTHKIT_ENABLED: bool = True
    GOOGLE_FIT_ENABLED: bool = True

    class Config:
        env_file = ".env"


settings = Settings()
