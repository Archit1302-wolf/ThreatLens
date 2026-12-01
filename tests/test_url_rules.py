import pytest

from app.rules.url_rules import check_url, registered_domain, unleet


def rules(url):
    return {f.rule for f in check_url(url)}


@pytest.mark.parametrize(
    "url, expected",
    [
        ("http://192.168.4.20/login", {"ip_host", "no_https", "login_words"}),
        ("https://google.com@evil.example/", {"at_sign"}),
        ("https://xn--pypal-4ve.com", {"punycode"}),
        ("https://free-prizes.xyz", {"bad_tld"}),
        ("https://bit.ly/3abcd", {"shortener"}),
        ("https://paypa1-secure.com/verify", {"brand_lookalike", "login_words"}),
        ("https://paypal.com.account-check.top/", {"brand_lookalike", "bad_tld", "login_words"}),
        ("https://files.example.com/invoice.exe", {"risky_file"}),
    ],
)
def test_suspicious_urls(url, expected):
    assert expected <= rules(url)


@pytest.mark.parametrize(
    "url",
    [
        "https://www.google.com/search?q=zero+trust",
        "https://github.com/archit/threatlens",
        "https://www.paypal.com/signin",
        "python.org",
    ],
)
def test_clean_urls_have_no_findings(url):
    assert rules(url) == set()


def test_evidence_is_defanged():
    finding = check_url("http://192.168.4.20/login")[0]
    assert "hxxp" in finding.evidence and "[.]" in finding.evidence


def test_no_https_only_when_scheme_is_written():
    assert "no_https" not in rules("example.com")


def test_registered_domain_handles_country_suffixes():
    assert registered_domain("login.paypal.com") == "paypal.com"
    assert registered_domain("mail.sbi.co.in") == "sbi.co.in"


def test_unleet():
    assert unleet("paypa1") == "paypal"
    assert unleet("rnicrosoft") == "microsoft"
