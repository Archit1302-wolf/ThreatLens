from app.schemas import Finding


def finding(rule, category, severity, title, detail, evidence="") -> Finding:
    """One place to build a Finding so every rule file looks the same."""
    return Finding(
        rule=rule,
        category=category,
        severity=severity,
        title=title,
        detail=detail,
        evidence=evidence,
    )


def snippet(text: str, start: int, end: int, pad: int = 25) -> str:
    """The matched words plus a little context on each side, for evidence."""
    left = max(0, start - pad)
    right = min(len(text), end + pad)
    prefix = "..." if left > 0 else ""
    suffix = "..." if right < len(text) else ""
    return f"{prefix}{text[left:right].strip()}{suffix}"
