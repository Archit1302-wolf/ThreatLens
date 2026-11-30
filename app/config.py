import os
from dataclasses import dataclass, field

from dotenv import load_dotenv

PROVIDERS = ("openai", "gemini", "demo")
DEFAULT_MODELS = {"openai": "gpt-4o-mini", "gemini": "gemini-3.1-flash-lite"}
DEFAULT_BASE_URLS = {
    "openai": "https://api.openai.com/v1",
    "gemini": "https://generativelanguage.googleapis.com/v1beta",
}


@dataclass(frozen=True)
class Settings:
    llm_provider: str = "demo"
    # repr=False keeps the key out of logs and error pages.
    llm_api_key: str = field(default="", repr=False)
    llm_model: str = ""
    llm_base_url: str = ""
    llm_timeout: float = 20.0
    rate_limit_per_minute: int = 20

    @property
    def llm_ready(self) -> bool:
        return self.llm_provider in ("openai", "gemini") and bool(self.llm_api_key)

    @property
    def model(self) -> str:
        return self.llm_model or DEFAULT_MODELS.get(self.llm_provider, "")

    @property
    def base_url(self) -> str:
        url = self.llm_base_url or DEFAULT_BASE_URLS.get(self.llm_provider, "")
        return url.rstrip("/")


def _number(name: str, default, cast):
    try:
        return cast(os.getenv(name, default))
    except (TypeError, ValueError):
        return default


def load_settings() -> Settings:
    load_dotenv()  # reads .env if it exists; real environment variables win
    provider = os.getenv("LLM_PROVIDER", "demo").strip().lower()
    if provider not in PROVIDERS:
        provider = "demo"
    return Settings(
        llm_provider=provider,
        llm_api_key=os.getenv("LLM_API_KEY", "").strip(),
        llm_model=os.getenv("LLM_MODEL", "").strip(),
        llm_base_url=os.getenv("LLM_BASE_URL", "").strip(),
        llm_timeout=_number("LLM_TIMEOUT", 20.0, float),
        rate_limit_per_minute=_number("RATE_LIMIT_PER_MINUTE", 20, int),
    )
