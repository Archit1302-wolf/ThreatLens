from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.chat import handle_chat
from app.config import Settings, load_settings
from app.schemas import ChatRequest, ChatResponse
from app.security import install_security

STATIC_DIR = Path(__file__).resolve().parent.parent / "static"


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or load_settings()
    app = FastAPI(title="ThreatLens")
    app.state.settings = settings
    install_security(app, settings)

    @app.exception_handler(RequestValidationError)
    async def bad_input(request: Request, exc: RequestValidationError):
        first = exc.errors()[0]
        return JSONResponse(
            status_code=422,
            content={"error": f"Invalid message: {first['msg']}"},
        )

    @app.exception_handler(Exception)
    async def crashed(request: Request, exc: Exception):
        # Never send a stack trace to the browser. The real error is still in the server log.
        return JSONResponse(status_code=500, content={"error": "Something broke on our side. Try again."})

    @app.get("/health")
    def health():
        return {
            "status": "ok",
            "llm_mode": "live" if settings.llm_ready else "demo",
            "provider": settings.llm_provider,
        }

    @app.post("/api/chat", response_model=ChatResponse)
    async def chat(request: ChatRequest) -> ChatResponse:
        return await handle_chat(request.message, settings)

    @app.get("/", include_in_schema=False)
    def index():
        return FileResponse(STATIC_DIR / "index.html")

    app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
    return app


app = create_app()
