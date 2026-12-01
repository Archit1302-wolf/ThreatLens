"""Check a running ThreatLens from the outside. Run: python scripts/smoke.py https://your-app.onrender.com"""
import json
import sys
import urllib.request

PHISH = "URGENT: Your SBI account will be blocked within 24 hours. Update KYC at http://sbi-kyc-update.xyz/login"


def get(url):
    with urllib.request.urlopen(url, timeout=90) as response:  # free tier can take a minute to wake
        return response.status, response.headers, response.read().decode()  # headers ignore case


def post(url, payload):
    request = urllib.request.Request(
        url, data=json.dumps(payload).encode(), headers={"Content-Type": "application/json"}, method="POST"
    )
    with urllib.request.urlopen(request, timeout=90) as response:
        return response.status, json.loads(response.read())


def main(base: str) -> int:
    base = base.rstrip("/")
    checks = []
    status, _, body = get(f"{base}/health")
    checks.append(("health is ok", status == 200 and json.loads(body)["status"] == "ok"))
    status, headers, body = get(f"{base}/")
    checks.append(("home page loads", status == 200 and "ThreatLens" in body))
    checks.append(("CSP header present", "script-src 'self'" in headers.get("Content-Security-Policy", "")))
    status, data = post(f"{base}/api/chat", {"message": PHISH})
    checks.append(("phishing scored High or Critical", data["analysis"]["risk_label"] in ("High", "Critical")))
    checks.append((f"answer mode is {data['llm']['mode']}", data["llm"]["mode"] in ("live", "demo")))
    for name, ok in checks:
        print(f"{'PASS' if ok else 'FAIL'}  {name}")
    return 0 if all(ok for _, ok in checks) else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8000"))
