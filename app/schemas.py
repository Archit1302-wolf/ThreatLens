from typing import Literal

from pydantic import BaseModel, Field, field_validator

Category = Literal["url", "ip", "credential", "urgency", "secret", "pattern"]
Severity = Literal["info", "low", "medium", "high"]
RiskLabel = Literal["Low", "Medium", "High", "Critical"]


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)

    @field_validator("message")
    @classmethod
    def not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("message is blank")
        return value


class Finding(BaseModel):
    rule: str
    category: Category
    severity: Severity
    title: str
    detail: str
    evidence: str = ""


class Analysis(BaseModel):
    score: int = Field(ge=0, le=100)
    risk_label: RiskLabel
    findings: list[Finding] = []
    explanation: str


class LLMInfo(BaseModel):
    mode: Literal["live", "demo"]
    provider: str
    notice: str = ""


class ChatResponse(BaseModel):
    reply: str
    analysis: Analysis
    llm: LLMInfo
