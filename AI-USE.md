# How I used AI on this project

I built ThreatLens by following a day-by-day plan. Where I used AI, it is below. Every line of code here
I can explain; if you ask me about any file, I will walk you through it.

| Day | What I asked or generated | What I changed or learned |
|---|---|---|
| 1-2 | Scaffolded FastAPI `/health`, `pytest` config, `.gitignore`, and GitHub Actions CI | Learned why `.venv` is ignored while pinned `requirements*.txt` are committed |
| 3-4 | Generated Pydantic `ChatRequest`/`ChatResponse` schemas, `Settings`, and `create_app()` factory | Learned `repr=False` for secrets and why an app factory makes test isolation easy |
| 5 | Built `refang`, `defang`, `extract_urls`, and `extract_ips` regex extractors | Learned lookbehinds/lookaheads to skip `bob@gmail.com` and reject `1.2.3.4.5` |
| 6 | Built `unleet`, `registered_domain`, and `check_url` rules | Learned why checking `registered_domain` catches `paypal.com.account-check.top` |
| 7 | Built `check_ip` range classifier | Learned why documentation, link-local, and `0.0.0.0` must be checked before `is_private` |
| 8 | Built `check_credentials` and `check_urgency` rules | Learned 40-char request windows and 15-char negation lookbacks for `"Never share"` |
| 9 | Built Luhn check, secret masking, and reverse-order `redact()` | Learned why redacting from the end backwards preserves earlier match offsets |
| 10 | Built `score_findings`, `risk_label`, `explain`, `analyze`, and `/api/chat` wiring | Learned how per-category caps stop one category from drowning out other signals |
| 11 | Created the 40-message `eval/messages.json` set and `eval/run_eval.py` baseline | Measured ThreatLens (85% detection, 0% FP) vs keywords-only (75% detection, 45% FP) |
| 12-16 | Built dark chat UI, safe DOM helpers (`textContent` only), risk card, sample prompts, and compiled Tailwind | Learned why `innerHTML` causes XSS and why Tailwind needs full class names |
| 17-19 | Built async `httpx` LLM client, labelled demo fallback, CSP/security headers, rate limit, and safe 500s | Learned prompt-injection fencing (`<untrusted_input>`), header API auth, and sliding-window rate limits |
| 20-21 | Added `render.yaml`, full `README.md` with measured metrics, and `scripts/smoke.py` | Verified local Render start command and external smoke checks before shipping |

## The AI inside the app

ThreatLens calls Gemini only to explain a score. The score comes from rules in `app/rules/`, which I wrote
and tested. Secrets are removed before any text leaves the server. With no key it runs a labelled demo mode.
