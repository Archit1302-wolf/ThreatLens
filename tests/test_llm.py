"""No real network: httpx.MockTransport answers every request with a fake reply."""
import asyncio

import httpx
import pytest

from app.config import Settings
from app.llm import LLMError, complete

GEMINI = Settings(llm_provider="gemini", llm_api_key="test-key")
OPENAI = Settings(llm_provider="openai", llm_api_key="test-key")


def run(settings, handler):
    async def go():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await complete(settings, "hello", client)

    return asyncio.run(go())


def test_gemini_success_sends_key_in_header():
    def handler(request):
        assert request.headers["x-goog-api-key"] == "test-key"
        assert "key=" not in str(request.url)  # never put keys in URLs, they end up in logs
        return httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": "Gemini says hi"}]}}]})

    assert run(GEMINI, handler) == "Gemini says hi"


def test_openai_success():
    def handler(request):
        assert request.headers["authorization"] == "Bearer test-key"
        assert request.url.path.endswith("/chat/completions")
        return httpx.Response(200, json={"choices": [{"message": {"content": " OpenAI says hi "}}]})

    assert run(OPENAI, handler) == "OpenAI says hi"


@pytest.mark.parametrize(
    "status, words",
    [(400, "Check the API key"), (401, "rejected the API key"), (403, "rejected the API key"), (429, "rate limiting"), (500, "error (500)")],
)
def test_http_errors_become_safe_messages(status, words):
    with pytest.raises(LLMError) as err:
        run(GEMINI, lambda request: httpx.Response(status, json={"error": "secret details"}))
    assert words in str(err.value)
    assert "test-key" not in str(err.value)


def test_timeout():
    def handler(request):
        raise httpx.ReadTimeout("slow", request=request)

    with pytest.raises(LLMError, match="too long"):
        run(GEMINI, handler)


def test_garbage_answer():
    with pytest.raises(LLMError, match="could not read"):
        run(GEMINI, lambda request: httpx.Response(200, json={"unexpected": True}))


def test_empty_answer():
    with pytest.raises(LLMError, match="could not read"):
        run(OPENAI, lambda request: httpx.Response(200, json={"choices": [{"message": {"content": "  "}}]}))


def test_no_key_never_calls_the_network():
    with pytest.raises(LLMError, match="No AI key"):
        run(Settings(), lambda request: pytest.fail("network was called"))
