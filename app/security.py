import time
from collections import defaultdict, deque

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.config import Settings

MAX_BODY_BYTES = 16_000
WINDOW_SECONDS = 60
CSP = (
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; "
    "connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
)
# FastAPI's /docs page loads its own scripts from a CDN, so the strict CSP would break it.
NO_CSP_PATHS = ("/docs", "/redoc", "/openapi.json")


class RateLimiter:
    """Remembers when each client sent messages in the last minute. Memory only, resets on restart."""

    def __init__(self, limit: int, window: float = WINDOW_SECONDS, clock=time.monotonic):
        self.limit = limit
        self.window = window
        self.clock = clock
        self.hits: dict[str, deque] = defaultdict(deque)

    def allow(self, key: str) -> bool:
        now = self.clock()
        hits = self.hits[key]
        while hits and now - hits[0] >= self.window:
            hits.popleft()
        if len(hits) >= self.limit:
            return False
        hits.append(now)
        return True


def add_security_headers(path: str, response) -> None:
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    if not path.startswith(NO_CSP_PATHS):
        response.headers["Content-Security-Policy"] = CSP


def install_security(app: FastAPI, settings: Settings) -> None:
    limiter = RateLimiter(settings.rate_limit_per_minute)
    app.state.limiter = limiter

    @app.middleware("http")
    async def guard(request: Request, call_next):
        if request.method == "POST" and request.url.path == "/api/chat":
            size = request.headers.get("content-length", "")
            client = request.client.host if request.client else "unknown"
            if size.isdigit() and int(size) > MAX_BODY_BYTES:
                response = JSONResponse({"error": "Message too large."}, status_code=413)
            elif not limiter.allow(client):
                response = JSONResponse(
                    {"error": "Too many messages. Wait a minute and try again."}, status_code=429
                )
            else:
                response = await call_next(request)
        else:
            response = await call_next(request)
        add_security_headers(request.url.path, response)
        return response
