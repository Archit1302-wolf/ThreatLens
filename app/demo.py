"""Canned answers for when no AI is available. Always labelled, never pretending to be AI."""
from app.schemas import Analysis

LABEL = "**[DEMO]** "

TOPICS = {
    "zero trust": (
        "Zero Trust means: never trust, always verify. Being inside the office network does not make "
        "a device safe. Every request has to prove who it is, gets only the access it needs, and is "
        "checked again next time.\n"
        "- Verify every user and device, every time\n"
        "- Give the smallest access that still works\n"
        "- Assume an attacker is already inside and limit the damage"
    ),
    "phishing": (
        "Phishing is a fake message that tries to make you click, log in, pay or share a code. "
        "It copies a brand you trust and adds pressure so you act fast.\n"
        "- Check the real domain, not the name in the message\n"
        "- Never share an OTP or password by message\n"
        "- When unsure, open the official app yourself instead of the link"
    ),
}


def demo_reply(message: str, analysis: Analysis) -> str:
    serious = [f for f in analysis.findings if f.severity != "info"]
    lower = message.lower()
    if not serious:
        for topic, answer in TOPICS.items():
            if topic in lower:
                return LABEL + answer
        ips = [f for f in analysis.findings if f.category == "ip"]
        if ips:
            lines = [f"- `{f.evidence}`: {f.title}. {f.detail}" for f in ips]
            return LABEL + "Here is what those addresses are:\n" + "\n".join(lines)
    return LABEL + analysis.explanation
