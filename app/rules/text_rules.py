import re

from app.rules.base import finding, snippet

CREDENTIALS = re.compile(
    r"\b(passwords?|passcode|otp|one[- ]time (?:password|code)|pin|cvv|login details|"
    r"bank details|card (?:number|details)|aadhaar|net ?banking|"
    r"kyc(?: verification| details)?|account (?:details|information|info)|"
    r"(?:your|personal) (?:details|information))\b",
    re.IGNORECASE,
)
REQUEST = re.compile(r"\b(send|share|enter|confirm|verify|provide|reply with|give|update|tell|type)\b", re.IGNORECASE)
NEGATION = re.compile(r"\b(never|don't|do not|won't|will not|not)\b", re.IGNORECASE)
URGENCY = [
    r"\burgent(ly)?\b",
    r"\bimmediately\b",
    r"\bwithin \d+ ?(hours?|hrs?|minutes?|mins?)\b",
    r"\bact now\b",
    r"\b(account|card|number|service) (will be |has been |is )?(suspended|blocked|locked|closed|deactivated|disabled)\b",
    r"\bfinal (notice|warning|reminder)\b",
    r"\blast chance\b",
    r"\bexpires? (today|tonight|soon)\b",
    r"\blegal action\b",
    r"\b(verify|confirm|update) now\b",
]
URGENCY_RE = [re.compile(p, re.IGNORECASE) for p in URGENCY]
WINDOW = 40  # characters to look back for a request verb
PRIZE_LURE = re.compile(
    r"\b(?:you(?:'ve| have)? won|won (?:a |an )?(?:prize|lottery|iphone|reward|cash|\$?\d[\d,]*k?)|"
    r"claim (?:this|your|here|now|the prize|the reward)|lucky winner)\b",
    re.IGNORECASE,
)
PAYMENT_REQUEST = re.compile(
    r"\b(?:buy (?:\d+ )?(?:\w+ ){0,3}gift cards?|"
    r"scan (?:the |this )?qr(?: code)?|"
    r"(?:send|transfer|pay)(?: me)? (?:(?:rs\.?|inr|\$|usd)\s*)?\d[\d,]*k?\b(?:\s+\w+){0,3}\s+(?:amount|token|fee|rs|usd|rupees?|dollars?)|"
    r"(?:send|transfer|pay) (?:rs\.?|inr|\$|usd)\s*\d[\d,]*k?\b|"
    r"pay (?:a |the |(?:rs\.?|inr|\$|usd)\s*\d+ )?(?:\w+ ){0,2}fee)\b",
    re.IGNORECASE,
)


def _is_requested(text: str, cred_start: int) -> bool:
    """Return True if an un-negated request verb appears within WINDOW chars before cred_start."""
    before = text[max(0, cred_start - WINDOW) : cred_start]
    verbs = list(REQUEST.finditer(before))
    if not verbs:
        return False
    last_verb = verbs[-1]
    pre_verb = before[max(0, last_verb.start() - 15) : last_verb.start()]
    return not NEGATION.search(pre_verb)


def check_credentials(text: str) -> list:
    """[] if no credential word. One "credential_request" (high) if any credential word is asked for.
    Otherwise one "credential_mention" (low). Category "credential". Evidence: snippet() around the word."""
    first_mention = None
    for match in CREDENTIALS.finditer(text):
        if first_mention is None:
            first_mention = match
        if _is_requested(text, match.start()):
            return [
                finding(
                    "credential_request",
                    "credential",
                    "high",
                    "Asks for your credentials",
                    f"The message wants your {match.group(0)}. No real company asks for this by message.",
                    snippet(text, match.start(), match.end()),
                )
            ]

    if first_mention is None:
        return []
    return [
        finding(
            "credential_mention",
            "credential",
            "low",
            "Mentions a password or code",
            "Talks about a credential, though it does not clearly ask you to send it.",
            snippet(text, first_mention.start(), first_mention.end()),
        )
    ]


def check_urgency(text: str) -> list:
    """[] if no urgency pattern matches. One "urgency" (low) if exactly one matches.
    One "pressure" (medium) if two or more match. Category "urgency"."""
    matched = [m.group(0) for pattern in URGENCY_RE if (m := pattern.search(text))]
    if not matched:
        return []
    evidence = ", ".join(matched[:3])
    if len(matched) == 1:
        return [
            finding(
                "urgency",
                "urgency",
                "low",
                "Creates a sense of urgency",
                "Scams often push you to act fast before you think.",
                evidence,
            )
        ]
    return [
        finding(
            "pressure",
            "urgency",
            "medium",
            "Uses high-pressure wording",
            "Multiple urgent or threatening phrases are a common scam tactic.",
            evidence,
        )
    ]


def check_scam_patterns(text: str) -> list:
    """Detect prize/reward lures, payment/QR/gift-card requests, and advance-fee combos."""
    findings = []
    prize = PRIZE_LURE.search(text)
    payment = PAYMENT_REQUEST.search(text)
    if prize:
        findings.append(
            finding(
                "prize_lure",
                "pattern",
                "high",
                "Promises a prize or reward",
                "Scammers lure victims with unexpected winnings or rewards.",
                snippet(text, prize.start(), prize.end()),
            )
        )
    if payment:
        findings.append(
            finding(
                "payment_request",
                "pattern",
                "high",
                "Asks you to send money or pay a fee",
                "Unsolicited requests to send money, tokens, gift cards, or scan a payment QR code are a common scam.",
                snippet(text, payment.start(), payment.end()),
            )
        )
    if prize and payment:
        findings.append(
            finding(
                "advance_fee_scam",
                "pattern",
                "high",
                "Advance-fee scam pattern",
                "Asking you to pay, send tokens, or scan a QR code to claim a prize is a classic scam.",
                f"{prize.group(0)} + {payment.group(0)}",
            )
        )
    return findings
