import ipaddress

from app.rules.base import finding
from app.rules.extract import defang
from app.schemas import Finding

DOCUMENTATION = [ipaddress.ip_network(n) for n in ("192.0.2.0/24", "198.51.100.0/24", "203.0.113.0/24")]
CGNAT = ipaddress.ip_network("100.64.0.0/10")


def check_ip(ip: str) -> Finding:
    """Exactly one finding (category "ip"). Public addresses are "low", every other kind is "info"."""
    addr = ipaddress.ip_address(ip)
    evidence = defang(ip)

    # Order matters: Python flags documentation, link-local, and 0.0.0.0 as is_private.
    checks = (
        (any(addr in net for net in DOCUMENTATION), "ip_documentation", "info", "Documentation IP address", "Reserved for examples and textbooks, not used on the real internet."),
        (addr in CGNAT, "ip_cgnat", "info", "Carrier-grade NAT IP address", "Shared inside an internet provider's network, not reachable directly."),
        (addr.is_loopback, "ip_loopback", "info", "Loopback IP address", "Points back to your own device (localhost)."),
        (addr.is_link_local, "ip_link_local", "info", "Link-local IP address", "Only valid on the immediate local link when automatic setup fails."),
        (addr.is_reserved or addr.is_unspecified, "ip_reserved", "info", "Reserved IP address", "Set aside by standards and not assigned to normal public servers."),
        (addr.is_multicast, "ip_multicast", "info", "Multicast IP address", "Used for group broadcasts on a network rather than a website."),
        (addr.is_private, "ip_private", "info", "Private network address", "Only reachable inside a home or office network."),
    )
    for matched, rule, severity, title, detail in checks:
        if matched:
            return finding(rule, "ip", severity, title, detail, evidence)

    return finding(
        "ip_public",
        "ip",
        "low",
        "Public IP address",
        "Reachable on the public internet; check context before trusting it.",
        evidence,
    )
