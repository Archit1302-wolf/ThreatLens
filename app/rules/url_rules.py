import re
from urllib.parse import urlsplit

from app.rules.base import finding
from app.rules.extract import defang

RISKY_TLDS = {"zip", "mov", "xyz", "top", "tk", "ml", "ga", "cf", "gq", "click", "link", "live", "shop", "online", "site"}
SHORTENERS = {"bit.ly", "tinyurl.com", "t.co", "goo.gl", "is.gd", "ow.ly", "cutt.ly", "rb.gy", "shorturl.at"}
MULTI_PART_SUFFIXES = {"co.in", "net.in", "org.in", "gov.in", "ac.in", "co.uk", "org.uk", "com.au", "co.jp"}
OFFICIAL = {
    "paypal": {"paypal.com"},
    "google": {"google.com", "google.co.in"},
    "microsoft": {"microsoft.com", "live.com", "office.com"},
    "apple": {"apple.com", "icloud.com"},
    "amazon": {"amazon.com", "amazon.in"},
    "netflix": {"netflix.com"},
    "facebook": {"facebook.com"},
    "instagram": {"instagram.com"},
    "hdfc": {"hdfcbank.com"},
    "icici": {"icicibank.com"},
}
ALL_OFFICIAL = set().union(*OFFICIAL.values())
NAMES = {"paypal": "PayPal", "hdfc": "HDFC Bank", "icici": "ICICI Bank"}
RISKY_FILES = (".exe", ".scr", ".apk", ".bat", ".js", ".vbs", ".msi", ".iso")
LOGIN_WORDS = re.compile(r"login|signin|verify|account|update|secure|password|wallet|kyc", re.IGNORECASE)
LEET = str.maketrans({"0": "o", "1": "l", "3": "e", "4": "a", "5": "s", "7": "t"})
IPV4 = re.compile(r"^\d{1,3}(\.\d{1,3}){3}$")


def unleet(host: str) -> str:
    """paypa1 -> paypal, rnicrosoft -> microsoft. Use LEET, then replace "rn" with "m"."""
    return host.lower().translate(LEET).replace("rn", "m")


def registered_domain(host: str) -> str:
    """login.paypal.com -> paypal.com, mail.sbi.co.in -> sbi.co.in, an IP stays as it is."""
    cleaned = host.lower().rstrip(".")
    if not cleaned or IPV4.match(cleaned):
        return cleaned
    parts = [p for p in cleaned.split(".") if p]
    if len(parts) <= 2:
        return cleaned
    last_two = ".".join(parts[-2:])
    if last_two in MULTI_PART_SUFFIXES and len(parts) >= 3:
        return ".".join(parts[-3:])
    return last_two


def _find_brand_lookalike(host: str, domain: str) -> str | None:
    """Return the first impersonated brand key found in host parts, if any."""
    tokens = [t for t in re.split(r"[.-]", unleet(host)) if t]
    for token in tokens:
        for brand, official_domains in OFFICIAL.items():
            if token.startswith(brand) and domain not in official_domains:
                return brand
    return None


def check_url(url: str) -> list:
    """Return a list of Finding objects (category "url") for one link. Clean link: []."""
    has_scheme = "://" in url
    parsed = urlsplit(url if has_scheme else f"http://{url}")
    host = (parsed.hostname or "").lower()
    domain = registered_domain(host)
    tld = host.rsplit(".", 1)[-1] if "." in host else ""
    shown = defang(url)
    is_ip = bool(IPV4.match(host))

    findings = []

    def add(rule: str, severity: str, title: str, detail: str) -> None:
        findings.append(finding(rule, "url", severity, title, detail, shown))

    if is_ip:
        add("ip_host", "high", "Link uses a raw IP address", "Real services normally use a domain name instead of a bare IP.")
    if "@" in parsed.netloc:
        add("at_sign", "high", "Link uses '@' to hide its destination", "Everything before '@' in a web address is ignored by browsers.")
    if any(part.startswith("xn--") for part in host.split(".")):
        add("punycode", "high", "Internationalized (punycode) domain", "Punycode domains can disguise look-alike characters as familiar brands.")
    if not is_ip and tld in RISKY_TLDS:
        add("bad_tld", "medium", f"Unusual domain ending .{tld}", "Cheap endings like this are popular with scam sites.")
    if domain in SHORTENERS:
        add("shortener", "medium", "Link uses a URL shortener", "Short links hide the real destination until you open them.")

    brand = _find_brand_lookalike(host, domain)
    if brand is not None:
        brand_name = NAMES.get(brand, brand.title())
        add("brand_lookalike", "high", f"Possible {brand_name} look-alike link", f"The address mentions {brand_name} but is not an official {brand_name} domain.")

    if has_scheme and url.lower().startswith("http://"):
        add("no_https", "low", "Link is not encrypted (http://)", "Sensitive details sent over http:// are not protected in transit.")
    if parsed.path.lower().endswith(RISKY_FILES):
        add("risky_file", "high", "Link points to an executable or installer file", "Opening downloaded programs or scripts from messages is risky.")
    if LOGIN_WORDS.search(f"{host}{parsed.path}") and domain not in ALL_OFFICIAL:
        add("login_words", "medium", "Account or login terms in unverified link", "Scam links often include words like login, verify, or KYC to look official.")
    if len(url) > 100:
        add("long", "low", "Unusually long link", "Long links are sometimes used to hide the real domain name.")

    return findings
