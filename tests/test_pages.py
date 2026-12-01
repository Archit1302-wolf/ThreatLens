def test_home_page_is_served(client):
    response = client.get("/")
    assert response.status_code == 200
    assert "ThreatLens" in response.text
    assert 'id="chat-form"' in response.text
