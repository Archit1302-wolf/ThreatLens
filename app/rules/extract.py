import re

# Only bare words ending in one of these count as domains ("python.org" yes, "report.pdf" no).
KNOWN_TLDS = {
    "com", "org", "net", "in", "io", "co", "uk", "us", "de", "at", "me", "ly", "gl",
    "info", "biz", "edu", "gov", "ac", "app", "dev", "ai",
    "xyz", "top", "tk", "ml", "ga", "cf", "gq", "zip", "mov",
    "click", "link", "live", "shop", "online", "site", "ru", "cn",
}

_TRAILING_PUNCT = ".,;:!?)]}'\""
_SCHEME_URL_RE = r"https?://[^\s<>]+"
_WWW_URL_RE = r"(?<![@\w.-])www\.[^\s<>]+"
_BARE_DOMAIN_RE = r"(?<![@\w.-])(?:[a-z0-9-]+\.)+(?P<tld>[a-z]{2,})\b(?:/[^\s<>]*)?"
_URL_RE = re.compile(
    f"(?:{_SCHEME_URL_RE}|{_WWW_URL_RE}|{_BARE_DOMAIN_RE})",
    re.IGNORECASE,
)

_OCTET = r"(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)"
_IP_RE = re.compile(rf"(?<![\d.]){_OCTET}(?:\.{_OCTET}){{3}}(?!\d|\.\d)")


def refang(text: str) -> str:
    """hxxp://evil[.]com -> http://evil.com   Also (.) {.} and [:]"""
    text = text.replace("[:]", ":")
    text = text.replace("[.]", ".").replace("(.)", ".").replace("{.}", ".")
    return re.sub(r"\bhxxp(s?)://", r"http\1://", text, flags=re.IGNORECASE)


def defang(value: str) -> str:
    """http://evil.com -> hxxp://evil[.]com   Only the http at the start changes."""
    out = re.sub(r"^http(s?)://", r"hxxp\1://", value, flags=re.IGNORECASE)
    return out.replace(".", "[.]")


def _unique_in_order(items) -> list[str]:
    return list(dict.fromkeys(items))


def extract_urls(text: str) -> list[str]:
    """Every link, in order, no duplicates, trailing . , ; : ! ? ) ] } ' \" removed."""
    urls: list[str] = []
    for match in _URL_RE.finditer(text):
        tld = match.group("tld")
        if tld is not None and tld.lower() not in KNOWN_TLDS:
            continue
        cleaned = match.group(0).rstrip(_TRAILING_PUNCT)
        if cleaned:
            urls.append(cleaned)
    return _unique_in_order(urls)


def extract_ips(text: str) -> list[str]:
    """Every IPv4 address, in order, no duplicates."""
    return _unique_in_order(match.group(0) for match in _IP_RE.finditer(text))
