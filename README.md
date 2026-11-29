# ZeroGuard

A chatbot that checks suspicious messages, links and IP addresses and explains the risk in plain English.

Status: in progress. Day 2 of 25.

## Run it locally

    python -m venv .venv
    # Windows: .venv\Scripts\activate    Mac/Linux: source .venv/bin/activate
    pip install -r requirements-dev.txt
    uvicorn app.main:app --reload

Open http://127.0.0.1:8000/health

## Run the tests

    pytest -q

