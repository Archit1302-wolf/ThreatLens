import pytest

from app.rules.secrets import find_secrets, luhn_ok, redact

AWS = "AKIAIOSFODNN7EXAMPLE"
GITHUB = "ghp_" + "a" * 36
OPENAI = "sk-" + "b" * 30
JWT = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U"


@pytest.mark.parametrize(
    "text, rule",
    [
        (f"my key is {AWS}", "aws_access_key"),
        (f"token {GITHUB}", "github_token"),
        (f"OPENAI_API_KEY={OPENAI}", "api_key"),
        ("-----BEGIN RSA PRIVATE KEY-----\nMIIE...", "private_key"),
        (f"Bearer {JWT}", "jwt"),
        ("password: hunter22", "inline_password"),
        ("card 4111 1111 1111 1111 exp 12/29", "card_number"),
    ],
)
def test_finds_each_secret(text, rule):
    rules = {f.rule for f in find_secrets(text)}
    assert rule in rules


def test_evidence_is_masked():
    [result] = find_secrets(f"key {AWS}")
    assert result.evidence == "AKIA****"
    assert AWS not in result.model_dump_json()


def test_password_followed_by_link_is_not_a_secret():
    assert find_secrets("Reset your password: https://example.com/reset") == []


def test_random_long_number_is_not_a_card():
    assert luhn_ok("4111 1111 1111 1111")
    assert not luhn_ok("1234 5678 9012 3456")
    assert find_secrets("order 1234 5678 9012 3456") == []


def test_redact_removes_every_secret():
    text = f"aws {AWS} and password=hunter22 ok"
    clean = redact(text)
    assert AWS not in clean and "hunter22" not in clean
    assert "[REDACTED:aws_access_key]" in clean
    assert "[REDACTED:inline_password]" in clean
    assert clean.endswith(" ok")


def test_redact_leaves_normal_text_alone():
    assert redact("nothing secret here") == "nothing secret here"
