import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


@pytest.fixture
def make_client():
    """Build a test client with any settings you want, e.g. make_client(llm_provider="gemini")."""

    def _make(**overrides) -> TestClient:
        return TestClient(create_app(Settings(**overrides)))

    return _make


@pytest.fixture
def client(make_client):
    return make_client()
