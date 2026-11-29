from app.config import Settings
from app.rules.scoring import analyze
from app.schemas import ChatResponse, LLMInfo


def handle_chat(message: str, settings: Settings) -> ChatResponse:
    analysis = analyze(message)
    return ChatResponse(
        reply=analysis.explanation,
        analysis=analysis,
        llm=LLMInfo(mode="demo", provider="rules", notice="Rules only. AI explanations arrive later."),
    )
