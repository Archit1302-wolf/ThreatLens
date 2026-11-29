from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.config import Settings, load_settings
from app.schemas import Analysis, ChatRequest, ChatResponse, LLMInfo


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or load_settings()
    app = FastAPI(title="ZeroGuard")
    app.state.settings = settings

    @app.exception_handler(RequestValidationError)
    async def bad_input(request: Request, exc: RequestValidationError):
        first = exc.errors()[0]
        return JSONResponse(
            status_code=422,
            content={"error": f"Invalid message: {first['msg']}"},
        )

    @app.get("/health")
    def health():
        return {
            "status": "ok",
            "llm_mode": "live" if settings.llm_ready else "demo",
            "provider": settings.llm_provider,
        }

    @app.post("/api/chat", response_model=ChatResponse)
    def chat(request: ChatRequest) -> ChatResponse:
        analysis = Analysis(
            score=0,
            risk_label="Low",
            findings=[],
            explanation=f"Stub reply. You sent {len(request.message)} characters.",
        )
        return ChatResponse(
            reply=analysis.explanation,
            analysis=analysis,
            llm=LLMInfo(mode="demo", provider="none", notice="Stub: no analysis yet."),
        )

    return app


app = create_app()
