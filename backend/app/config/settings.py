from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    # Application
    app_name: str = "Gym Management System"
    app_env: str = "development"
    debug: bool = True
    secret_key: str = "change-this-super-secret-key"

    # Database
    database_url: str = "postgresql+asyncpg://gym_user:gym_pass@localhost:5432/gymdb"

    # JWT
    jwt_secret_key: str = "change-this-jwt-secret-key"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    refresh_token_expire_days: int = 7

    # CORS
    allowed_origins: str = '["http://localhost:3000"]'

    # Redis
    redis_url: str = "redis://localhost:6379/0"


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
