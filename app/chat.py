import re

import httpx

from app.config import Settings
from app.demo import demo_reply
from app.llm import LLMError, complete
from app.rules.scoring import analyze
from app.rules.secrets import redact
from app.schemas import Analysis, ChatResponse, LLMInfo

TAG = re.compile(r"</?\s*untrusted_input\s*>", re.IGNORECASE)


def build_prompt(message: str, analysis: Analysis) -> str:
    """What the AI sees: the rule result plus the user's text, secrets removed, fenced in tags."""
    safe = TAG.sub("", redact(message))  # the user cannot close our tag early
    findings = "\n".join(f"- [{f.severity}] {f.title}: {f.detail}" for f in analysis.findings) or "- none"
    return (
        f"Rule engine result: {analysis.risk_label} risk, score {analysis.score}/100.\n"
        f"Findings:\n{findings}\n\n"
        f"<untrusted_input>\n{safe}\n</untrusted_input>"
    )


def _demo(message: str, analysis: Analysis, notice: str) -> ChatResponse:
    return ChatResponse(
        reply=demo_reply(message, analysis),
        analysis=analysis,
        llm=LLMInfo(mode="demo", provider="demo", notice=notice),
    )


async def handle_chat(message: str, settings: Settings, client: httpx.AsyncClient | None = None) -> ChatResponse:
    analysis = analyze(message)  # the score always comes from the rules, AI or not
    if not settings.llm_ready:
        return _demo(message, analysis, "Demo mode: no AI key is set, so answers come from built-in rules.")
    try:
        text = await complete(settings, build_prompt(message, analysis), client)
    except LLMError as exc:
        return _demo(message, analysis, f"Demo mode: {exc} Showing the built-in answer instead.")
    return ChatResponse(
        reply=text,
        analysis=analysis,
        llm=LLMInfo(mode="live", provider=settings.llm_provider),
    )
