from app.rules.scoring import analyze, risk_label, score_findings
from app.rules.base import finding

PHISH = (
    "URGENT: your account will be suspended within 24 hours. "
    "Verify your password at http://paypa1-secure.xyz/login now."
)


def make(category, severity):
    return finding("test", category, severity, "t", "d")


def test_weights_add_up():
    assert score_findings([make("url", "high"), make("urgency", "low")]) == 32


def test_category_caps():
    many = [make("url", "high")] * 5  # 125 points, capped at 50
    assert score_findings(many) == 50


def test_total_is_capped_at_100():
    everything = [make(c, "high") for c in ("url", "url", "credential", "credential", "secret", "secret", "pattern")]
    assert score_findings(everything) == 100


def test_info_counts_zero():
    assert score_findings([make("ip", "info")]) == 0


def test_label_boundaries():
    assert [risk_label(s) for s in (0, 19, 20, 44, 45, 69, 70, 100)] == [
        "Low", "Low", "Medium", "Medium", "High", "High", "Critical", "Critical"]


def test_classic_phish_is_critical():
    result = analyze(PHISH)
    rules = {f.rule for f in result.findings}
    assert result.risk_label == "Critical"
    assert {"brand_lookalike", "credential_request", "pressure", "urgency_plus_request"} <= rules


def test_findings_sorted_high_first():
    severities = [f.severity for f in analyze(PHISH).findings]
    order = ["high", "medium", "low", "info"]
    assert severities == sorted(severities, key=order.index)


def test_harmless_question_is_low():
    result = analyze("What is Zero Trust security?")
    assert result.score == 0
    assert result.risk_label == "Low"
    assert "no warning signs" in result.explanation


def test_private_ip_is_low_and_explained():
    result = analyze("What is 192.168.1.1?")
    assert result.risk_label == "Low"
    assert result.findings[0].rule == "ip_private"


def test_defanged_link_is_still_caught():
    assert analyze("go to hxxp://192[.]168[.]4[.]20/login").score >= 20


def test_ip_inside_link_is_not_counted_twice():
    rules = [f.rule for f in analyze("http://8.8.8.8/x").findings]
    assert "ip_public" not in rules


def test_advance_fee_scam_scores_critical():
    result = analyze("Hello you have won 10k\nTo claim this just scan the qr code and send me 5k token amount")
    assert result.risk_label == "Critical"
    assert result.score >= 70
