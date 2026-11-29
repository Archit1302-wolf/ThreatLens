import pytest

from app.rules.ip_rules import check_ip


@pytest.mark.parametrize(
    "ip, rule, severity",
    [
        ("127.0.0.1", "ip_loopback", "info"),
        ("10.1.2.3", "ip_private", "info"),
        ("172.16.5.4", "ip_private", "info"),
        ("192.168.1.1", "ip_private", "info"),
        ("169.254.10.10", "ip_link_local", "info"),
        ("100.64.1.1", "ip_cgnat", "info"),
        ("192.0.2.55", "ip_documentation", "info"),
        ("224.0.0.1", "ip_multicast", "info"),
        ("0.0.0.0", "ip_reserved", "info"),
        ("240.0.0.1", "ip_reserved", "info"),
        ("8.8.8.8", "ip_public", "low"),
    ],
)
def test_ip_categories(ip, rule, severity):
    result = check_ip(ip)
    assert result.rule == rule
    assert result.severity == severity
    assert result.category == "ip"


def test_evidence_is_defanged():
    assert check_ip("8.8.8.8").evidence == "8[.]8[.]8[.]8"
