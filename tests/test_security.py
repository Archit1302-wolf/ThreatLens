from fastapi.testclient import TestClient

import app.main
from app.config import Settings
from app.main import create_app
from app.security import RateLimiter


def test_security_headers_on_home_page(client):
    headers = client.get("/").headers
    assert "script-src 'self'" in headers["content-security-policy"]
    assert headers["x-content-type-options"] == "nosniff"
    assert headers["x-frame-options"] == "DENY"
    assert headers["referrer-policy"] == "no-referrer"


def test_docs_still_work_without_csp(client):
    response = client.get("/docs")
    assert response.status_code == 200
    assert "content-security-policy" not in response.headers


def test_rate_limit(make_client):
    client = make_client(rate_limit_per_minute=2)
    codes = [client.post("/api/chat", json={"message": "hi"}).status_code for _ in range(3)]
    assert codes == [200, 200, 429]
    assert "Too many" in client.post("/api/chat", json={"message": "hi"}).json()["error"]


def test_health_is_not_rate_limited(make_client):
    client = make_client(rate_limit_per_minute=1)
    assert all(client.get("/health").status_code == 200 for _ in range(5))


def test_huge_body_is_refused(client):
    response = client.post("/api/chat", json={"message": "a" * 20_000})
    assert response.status_code == 413


def test_limiter_forgets_after_a_minute():
    now = [0.0]
    limiter = RateLimiter(limit=1, window=60, clock=lambda: now[0])
    assert limiter.allow("me")
    assert not limiter.allow("me")
    now[0] = 61
    assert limiter.allow("me")


def test_crash_returns_safe_500(monkeypatch):
    async def boom(*args, **kwargs):
        raise RuntimeError("database password is hunter22")

    monkeypatch.setattr(app.main, "handle_chat", boom)
    client = TestClient(create_app(Settings()), raise_server_exceptions=False)
    response = client.post("/api/chat", json={"message": "hi"})
    assert response.status_code == 500
    assert "hunter22" not in response.text
    assert response.json()["error"].startswith("Something broke")
