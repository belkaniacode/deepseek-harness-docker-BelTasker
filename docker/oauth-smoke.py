"""Check Codex OAuth initiation locally, then cancel; never log in or print tokens."""

import http.cookiejar
import json
from pathlib import Path
import subprocess
import urllib.parse
import urllib.error
import urllib.request

root = Path(__file__).resolve().parent.parent
url = subprocess.check_output(["python3", "-I", str(root / "docker/open-url.py")], cwd=root, text=True).strip()
opener = urllib.request.build_opener(
    urllib.request.ProxyHandler({}), urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()),
)
with opener.open(url, timeout=30) as response:
    response.read()


def call(endpoint, payload):
    method = "subscriptions-auth." + endpoint
    request = urllib.request.Request(
        "http://127.0.0.1:3080/api/" + method,
        data=json.dumps({"type": "client-request", "rpcId": "oauth-smoke", "method": method, "payload": payload}).encode(),
        headers={"Content-Type": "application/json", "Origin": "http://127.0.0.1:3080"},
    )
    with opener.open(request, timeout=30) as response:
        result = json.load(response)["result"]
    if not result["ok"]:
        raise RuntimeError("OAuth smoke API failed: " + result["error"]["code"])
    return result["value"]


status = call("status", {})["providers"]["codex"]
if status.get("busy") or status.get("accounts"):
    print("SKIP: an OAuth attempt or signed-in Codex account already exists; left untouched")
else:
    started = False
    try:
        result = call("login", {"provider": "codex"})
        started = True
        authorize = urllib.parse.urlsplit(result["authorizeUrl"])
        query = urllib.parse.parse_qs(authorize.query)
        assert authorize.scheme == "https" and authorize.netloc == "auth.openai.com"
        assert query.get("code_challenge_method") == ["S256"]
        assert query.get("state") and query.get("code_challenge")
        redirect = urllib.parse.urlsplit(query["redirect_uri"][0])
        assert redirect.hostname in {"localhost", "127.0.0.1"} and redirect.port in {1455, 1457}
        print("PASS: Codex Connect creates official OpenAI OAuth URL with PKCE and state")
        # A wrong state is rejected without consuming the real attempt or exchanging tokens.
        for host in ("127.0.0.1", "[::1]"):
            probe = f"http://{host}:{redirect.port}/auth/callback?state=smoke-invalid&code=smoke-invalid"
            try:
                opener.open(probe, timeout=10)
            except urllib.error.HTTPError as error:
                assert error.code == 400 and error.read() == b"state mismatch"
            else:
                raise AssertionError("Callback accepted an invalid state")
            print("PASS: " + host + " callback reaches OAuth handler and rejects wrong state")
    finally:
        if started:
            call("cancel", {"provider": "codex"})
            print("PASS: test OAuth attempt cancelled; no account was connected")
