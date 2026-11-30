import pytest

from app.rules.text_rules import check_credentials, check_urgency


@pytest.mark.parametrize(
    "text",
    [
        "Please send your OTP to confirm the refund.",
        "Reply with your password to keep the account.",
        "Kindly share your card number and CVV.",
        "Enter your net banking login details here.",
        "Failure to update your details within 24 hours may result in account suspension.",
        "Please verify your account information immediately.",
        "Update KYC immediately to avoid suspension.",
    ],
)
def test_requests_are_high(text):
    [result] = check_credentials(text)
    assert result.rule == "credential_request"
    assert result.severity == "high"


@pytest.mark.parametrize(
    "text",
    [
        "Your OTP is 4821. Never share it with anyone.",
        "Your password was changed yesterday.",
        "Do not share your PIN with anyone, including bank staff.",
        "Never share your KYC or account details with anyone.",
    ],
)
def test_mentions_and_warnings_are_low(text):
    [result] = check_credentials(text)
    assert result.rule == "credential_mention"
    assert result.severity == "low"


def test_no_credentials():
    assert check_credentials("Lunch at 1?") == []


def test_one_urgency_phrase_is_low():
    [result] = check_urgency("Please reply immediately.")
    assert result.severity == "low"


def test_many_urgency_phrases_are_medium():
    [result] = check_urgency("URGENT: your account will be suspended within 24 hours.")
    assert result.rule == "pressure"
    assert result.severity == "medium"


def test_calm_text_has_no_urgency():
    assert check_urgency("See you at the library tomorrow.") == []
