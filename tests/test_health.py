def test_health_returns_ok(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "llm_mode": "demo", "provider": "demo"}


def test_health_reports_live_when_key_is_set(make_client):
    client = make_client(llm_provider="gemini", llm_api_key="fake-key")
    assert client.get("/health").json()["llm_mode"] == "live"
