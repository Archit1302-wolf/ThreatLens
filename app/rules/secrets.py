import re

from app.rules.base import finding

# (name, what it is, regex). For inline_password only group 1 (the value) is secret.
PATTERNS = [
    ("aws_access_key", "AWS access key", re.compile(r"\b(?:AKIA|ASIA)[0-9A-Z]{16}\b")),
    ("github_token", "GitHub token", re.compile(r"\bgh[pousr]_[A-Za-z0-9]{36,}\b")),
    ("api_key", "API key", re.compile(r"\bsk-[A-Za-z0-9_-]{20,}")),
    ("private_key", "private key", re.compile(r"-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----")),
    ("jwt", "login token (JWT)", re.compile(r"\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}")),
    ("inline_password", "password", re.compile(r"\b(?:password|passwd|pwd)\s*[:=]\s*(?!https?://)(\S{4,})", re.IGNORECASE)),
    ("card_number", "card number", re.compile(r"\b(?:\d[ -]?){12,18}\d\b")),
]


def luhn_ok(number: str) -> bool:
    """True if the digits (spaces and dashes ignored) are 13-19 long and pass the Luhn checksum."""
    digits_str = number.replace(" ", "").replace("-", "")
    if not digits_str.isdigit() or not (13 <= len(digits_str) <= 19):
        return False
    total = 0
    for idx, ch in enumerate(reversed(digits_str)):
        digit = int(ch)
        if idx % 2 == 1:
            digit *= 2
            if digit > 9:
                digit -= 9
        total += digit
    return total % 10 == 0


def mask(value: str) -> str:
    """First 4 characters plus "****"."""
    return f"{value[:4]}****"


def _matches(text: str):
    """Yield (name, label, start, end) for every validated secret match in text."""
    for name, label, pattern in PATTERNS:
        group_idx = 1 if name == "inline_password" else 0
        for match in pattern.finditer(text):
            if name == "card_number" and not luhn_ok(match.group(0)):
                continue
            start, end = match.span(group_idx)
            yield name, label, start, end


def find_secrets(text: str) -> list:
    """One high finding (category "secret") per secret found. Evidence is mask(secret), never the secret."""
    return [
        finding(
            name,
            "secret",
            "high",
            f"Pasted {label}",
            f"You pasted what looks like a {label}. Remove it from messages and rotate it if real.",
            mask(text[start:end]),
        )
        for name, label, start, end in _matches(text)
    ]


def redact(text: str) -> str:
    """Same text with every secret replaced by [REDACTED:rule_name]."""
    last_start = len(text) + 1
    for name, _label, start, end in sorted(_matches(text), key=lambda m: (m[2], m[3]), reverse=True):
        if end > last_start:
            continue
        text = f"{text[:start]}[REDACTED:{name}]{text[end:]}"
        last_start = start
    return text
