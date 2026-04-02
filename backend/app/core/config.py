from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Smart Pricing Automation System"
    app_version: str = "1.0.0"
    debug: bool = True
    database_url: str = "sqlite:///./smart_pricing.db"

    # Naver Shopping API
    naver_client_id: str = ""
    naver_client_secret: str = ""

    # 자동 수집 주기 (시간 단위, 기본 6시간)
    scrape_interval_hours: int = 6

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")


settings = Settings()
