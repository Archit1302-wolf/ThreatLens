# ThreatLens

A chatbot that checks suspicious messages, links and IP addresses, scores the risk from 0 to 100,
and explains it in plain English. Rules decide the score. An AI model (optional) only explains it.

Live demo: update with your Render URL after renaming/redeploying (free tier, the first load after a quiet spell takes about a minute)

## What it does

Paste: `URGENT: Your SBI account will be blocked within 24 hours. Update KYC at http://sbi-kyc-update.xyz/login`

Get: **Critical, 100/100**, with reasons: unusual `.xyz` domain, login words on an unknown site,
pressure language, and a request for your details.

It never opens a link. It is not an antivirus.

## How it works

    browser (static/)  --POST /api/chat-->  FastAPI (app/main.py)
                                              |
                                              +--> rules (app/rules/) -> score + findings
                                              +--> AI explanation (app/llm.py), or labelled demo answer

| Folder | What lives there |
|---|---|
| `app/rules/` | link, IP, credential, urgency and secret checks, plus scoring |
| `app/llm.py` | talks to Gemini or any OpenAI-compatible API with httpx |
| `app/security.py` | security headers, rate limit, body size limit |
| `static/` | the chat page: HTML, compiled Tailwind CSS, plain JavaScript modules |
| `eval/` | 40 labelled messages and the script that measures the rules |

## Run it locally

    python -m venv .venv
    # Windows: .venv\Scripts\activate    Mac/Linux: source .venv/bin/activate
    pip install -r requirements-dev.txt
    cp .env.example .env        # Windows: copy .env.example .env
    uvicorn app.main:app --reload

Open http://127.0.0.1:8000. Without an API key it runs in labelled demo mode.

## Test and measure

    pytest -q
    python -m eval.run_eval

| Method | Detection | False positives |
|---|---|---|
| Keywords only | 75% | 45% |
| ThreatLens rules | 100% | 0% |

## Deploy (Render free tier)

1. Push to GitHub.
2. Render dashboard: New, Blueprint, pick this repo. It reads `render.yaml`.
3. Paste your Gemini key into `LLM_API_KEY` when asked.
4. Open the URL and run `python scripts/smoke.py https://<your-service>.onrender.com`.

## Limits

- Rules only know what they were written to catch. Novel social-engineering scams with no link, no credential/payment request, and no urgency phrasing (or requests phrased more than 40 characters away from the credential word) can slip through.
- Extracts and classifies IPv4 addresses only (IPv6 addresses are not parsed).
- The rate limit lives in memory, so it resets when the server restarts.
- No accounts, no database, no chat history.

## How I used AI

See [AI-USE.md](AI-USE.md).
