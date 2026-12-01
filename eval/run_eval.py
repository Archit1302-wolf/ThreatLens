"""Measure the rules against a labelled set. Run: python -m eval.run_eval"""
import json
from pathlib import Path

from app.rules.scoring import analyze

MESSAGES = Path(__file__).with_name("messages.json")
THRESHOLD = 20  # score at or above this counts as "flagged" (Medium or worse)
KEYWORDS = ("password", "otp", "verify", "account", "urgent", "click", "login", "bank")


def keyword_flag(text: str) -> bool:
    """The dumb baseline: flag anything that contains a scary word."""
    lower = text.lower()
    return any(word in lower for word in KEYWORDS)


def rules_flag(text: str) -> bool:
    return analyze(text).score >= THRESHOLD


def measure(flagger, messages) -> dict:
    phish = [m for m in messages if m["label"] == "phishing"]
    legit = [m for m in messages if m["label"] == "legit"]
    caught = sum(flagger(m["text"]) for m in phish)
    false_alarms = sum(flagger(m["text"]) for m in legit)
    return {
        "detection": caught / len(phish),
        "false_positive": false_alarms / len(legit),
        "missed": [m["text"] for m in phish if not flagger(m["text"])],
        "wrongly_flagged": [m["text"] for m in legit if flagger(m["text"])],
    }


def load() -> list[dict]:
    return json.loads(MESSAGES.read_text(encoding="utf-8"))


def main() -> None:
    messages = load()
    print(f"{len(messages)} messages, flagged means score >= {THRESHOLD}\n")
    print(f"{'method':<15}{'detection':>10}{'false pos':>11}")
    for name, flagger in (("keywords only", keyword_flag), ("ThreatLens", rules_flag)):
        r = measure(flagger, messages)
        print(f"{name:<15}{r['detection']:>10.0%}{r['false_positive']:>11.0%}")
    result = measure(rules_flag, messages)
    for title, items in (("Missed", result["missed"]), ("Wrongly flagged", result["wrongly_flagged"])):
        print(f"\n{title} ({len(items)}):")
        for text in items:
            print(f"  - {text[:90]}")


if __name__ == "__main__":
    main()
