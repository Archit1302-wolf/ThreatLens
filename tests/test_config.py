from app.config import Settings, load_settings


def test_defaults_are_demo():
    settings = Settings()
    assert settings.llm_provider == "demo"
    assert settings.llm_ready is False


def test_unknown_provider_falls_back_to_demo(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "banana")
    assert load_settings().llm_provider == "demo"


def test_bad_number_uses_default(monkeypatch):
    monkeypatch.setenv("LLM_TIMEOUT", "fast")
    assert load_settings().llm_timeout == 20.0


def test_key_never_appears_in_repr():
    settings = Settings(llm_provider="gemini", llm_api_key="super-secret-value")
    assert "super-secret-value" not in repr(settings)
    assert settings.model == "gemini-3.1-flash-lite"
