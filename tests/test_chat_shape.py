def test_chat_returns_full_shape(client):
    response = client.post("/api/chat", json={"message": "hello"})
    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"reply", "analysis", "llm"}
    assert 0 <= body["analysis"]["score"] <= 100
    assert body["analysis"]["risk_label"] in {"Low", "Medium", "High", "Critical"}
    assert body["llm"]["mode"] in {"live", "demo"}


def test_empty_message_is_rejected(client):
    response = client.post("/api/chat", json={"message": ""})
    assert response.status_code == 422
    assert response.json()["error"].startswith("Invalid message")


def test_blank_message_is_rejected(client):
    response = client.post("/api/chat", json={"message": "    "})
    assert response.status_code == 422


def test_missing_message_is_rejected(client):
    response = client.post("/api/chat", json={})
    assert response.status_code == 422


def test_too_long_message_is_rejected(client):
    response = client.post("/api/chat", json={"message": "a" * 4001})
    assert response.status_code == 422
