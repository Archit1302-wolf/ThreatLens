def test_chat_runs_the_rules(client):
    body = client.post("/api/chat", json={"message": "Send your OTP now to http://bit.ly/x"}).json()
    assert body["analysis"]["score"] > 0
    assert body["reply"] == body["analysis"]["explanation"]
    assert any(f["rule"] == "shortener" for f in body["analysis"]["findings"])
