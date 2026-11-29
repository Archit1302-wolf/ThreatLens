import pytest

from app.rules.extract import defang, extract_ips, extract_urls, refang


def test_refang_restores_real_link():
    assert refang("hxxp://evil[.]com/login") == "http://evil.com/login"


def test_defang_breaks_the_link():
    assert defang("http://evil.com") == "hxxp://evil[.]com"


def test_finds_scheme_url_and_strips_full_stop():
    assert extract_urls("Go to https://example.com/a.") == ["https://example.com/a"]


def test_finds_www_and_bare_domains():
    urls = extract_urls("Try www.github.com or python.org today")
    assert urls == ["www.github.com", "python.org"]


@pytest.mark.parametrize(
    "text",
    ["mail me at bob@gmail.com", "see report.pdf", "version 1.2.3", "no links here"],
)
def test_ignores_things_that_are_not_links(text):
    assert extract_urls(text) == []


def test_removes_duplicates_and_keeps_order():
    text = "http://a.com http://b.com http://a.com"
    assert extract_urls(text) == ["http://a.com", "http://b.com"]


def test_ip_at_end_of_sentence():
    assert extract_ips("Is 8.8.8.8. safe?") == ["8.8.8.8"]


@pytest.mark.parametrize("text", ["999.1.1.1", "1.2.3.4.5", "version 10.0.0"])
def test_rejects_invalid_ips(text):
    assert extract_ips(text) == []


def test_finds_several_ips():
    assert extract_ips("from 10.0.0.1 to 192.168.1.20") == ["10.0.0.1", "192.168.1.20"]
