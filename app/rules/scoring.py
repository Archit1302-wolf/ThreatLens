from collections import defaultdict

from app.rules.base import finding
from app.rules.extract import extract_ips, extract_urls, refang
from app.rules.ip_rules import check_ip
from app.rules.secrets import find_secrets
from app.rules.text_rules import check_credentials, check_scam_patterns, check_urgency
from app.rules.url_rules import check_url
from app.schemas import Analysis

WEIGHTS = {"info": 0, "low": 7, "medium": 15, "high": 25}
CAPS = {"url": 50, "ip": 15, "credential": 30, "urgency": 20, "secret": 50, "pattern": 75}
ORDER = {"high": 0, "medium": 1, "low": 2, "info": 3}
ADVICE = {
    "Low": "Nothing here looks like an attack. Stay normal-careful.",
    "Medium": "Be careful. Check the sender another way before you click or reply.",
    "High": "Treat this as a scam until proven otherwise. Do not click, reply or pay.",
    "Critical": "This matches a known attack pattern. Delete it and report it.",
}


def score_findings(findings) -> int:
    """Sum WEIGHTS per category, cap each category at CAPS[category], cap the total at 100."""
    by_category: dict[str, int] = defaultdict(int)
    for item in findings:
        by_category[item.category] += WEIGHTS.get(item.severity, 0)
    total = sum(min(points, CAPS.get(cat, 100)) for cat, points in by_category.items())
    return min(100, total)


def risk_label(score: int) -> str:
    """0-19 Low, 20-44 Medium, 45-69 High, 70+ Critical."""
    if score >= 70:
        return "Critical"
    if score >= 45:
        return "High"
    if score >= 20:
        return "Medium"
    return "Low"


def explain(score: int, label: str, findings) -> str:
    """First line: "Risk: <label> (<score>/100). Main reasons:" then "- title: detail" for the
    top 3 findings, then ADVICE[label]. With no non-info findings, say "I found no warning signs."
    plus "That does not prove it is safe. It means none of my rules matched." """
    non_info = [item for item in findings if item.severity != "info"]
    if not non_info:
        lines = ["I found no warning signs."]
        for item in findings[:3]:
            lines.append(f"- {item.title}: {item.detail}")
        lines.append("That does not prove it is safe. It means none of my rules matched.")
        return "\n".join(lines)

    lines = [f"Risk: {label} ({score}/100). Main reasons:"]
    for item in findings[:3]:
        lines.append(f"- {item.title}: {item.detail}")
    lines.append(ADVICE[label])
    return "\n".join(lines)


def analyze(text: str) -> Analysis:
    """Run every rule and return Analysis(score, risk_label, findings, explanation)."""
    clean = refang(text)
    urls = extract_urls(clean)
    ips = extract_ips(clean)

    findings = []
    for url in urls:
        findings.extend(check_url(url))
    for ip in ips:
        if not any(ip in url for url in urls):
            findings.append(check_ip(ip))

    findings.extend(check_credentials(clean))
    findings.extend(check_urgency(clean))
    findings.extend(check_scam_patterns(clean))
    findings.extend(find_secrets(text))

    has_urgency = any(item.category == "urgency" for item in findings)
    has_request = any(item.rule in ("credential_request", "payment_request") for item in findings)
    if has_urgency and has_request:
        findings.append(
            finding(
                "urgency_plus_request",
                "pattern",
                "high",
                "Classic phishing pattern",
                "Pressure plus a request for your details is the most common scam recipe.",
            )
        )

    findings.sort(key=lambda item: ORDER[item.severity])
    score = score_findings(findings)
    label = risk_label(score)
    return Analysis(
        score=score,
        risk_label=label,
        findings=findings,
        explanation=explain(score, label, findings),
    )
