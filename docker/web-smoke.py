"""Verify native token sign-in and browser assets without printing the token."""

import http.cookiejar
import json
from html import unescape
from pathlib import Path
import re
import subprocess
import urllib.parse
import urllib.request

root = Path(__file__).resolve().parent.parent
url = subprocess.check_output(
    ["python3", "-I", str(root / "docker/open-url.py")], cwd=root, text=True,
).strip()
assert url.startswith("http://127.0.0.1:3080/"), "Unexpected launch URL"
jar = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(
    urllib.request.ProxyHandler({}), urllib.request.HTTPCookieProcessor(jar),
)
with opener.open(url, timeout=30) as response:
    assert response.status == 200
    html = response.read().decode()
assert jar, "Token exchange did not set a session cookie"
assert "token=" not in response.url, "Token was not removed from final URL"
print("PASS: native Harness token exchange and signed session cookie")
print("Page title:", re.findall(r"<title>(.*?)</title>", html))
assets = re.findall(r'<script[^>]+src=[\"\x27]([^\"\x27]+)', html)
if not assets:
    assets = re.findall(r'<link[^>]+href=[\"\x27]([^\"\x27]+\.js[^\"\x27]*)', html)
assert assets, "Frontend JavaScript assets missing"
for asset in assets:
    asset_url = urllib.parse.urljoin("http://127.0.0.1:3080/", unescape(asset))
    assert urllib.parse.urlsplit(asset_url).netloc == "127.0.0.1:3080", "Non-local asset"
    with opener.open(asset_url, timeout=60) as response:
        assert response.status == 200 and response.read(), "Empty or failed JavaScript asset"
print("PASS: authenticated frontend HTML and JavaScript assets load")
assert "dsh-plugin-subscriptions" in html, "Subscription frontend missing"
for package in ("dsh-client-ui-settings-account", "dsh-client-ui-account-notifications"):
    assert package not in html, "DeepSeek sign-in component still enabled: " + package
print("PASS: DeepSeek account and sign-in notification components are disabled")
method = "subscriptions-auth.status"
request = urllib.request.Request(
    "http://127.0.0.1:3080/api/" + method,
    data=json.dumps({"type": "client-request", "rpcId": "subscription-smoke", "method": method, "payload": {}}).encode(),
    headers={"Content-Type": "application/json", "Origin": "http://127.0.0.1:3080"},
)
with opener.open(request, timeout=30) as response:
    status = json.load(response)
assert status["result"]["ok"], "Subscription status API failed"
providers = status["result"]["value"]["providers"]
assert "codex" in providers, "Codex subscription status missing"
print("PASS: subscription frontend and authenticated Codex status API are available")
method = "pluginManager/registries"
request = urllib.request.Request(
    "http://127.0.0.1:3080/api/" + method,
    data=json.dumps({"type": "client-request", "rpcId": "pnpm-smoke", "method": method, "payload": {"args": {}}}).encode(),
    headers={"Content-Type": "application/json", "Origin": "http://127.0.0.1:3080"},
)
with opener.open(request, timeout=30) as response:
    registries = json.load(response)["result"]
assert registries["ok"], "Plugin manager registry API failed"
assert registries["value"]["resolved"] == "https://registry.npmjs.org/", "Plugin manager could not run pnpm"
print("PASS: live web plugin manager runs pnpm and resolves the npm registry")
method = "pluginManager/inspect"
request = urllib.request.Request(
    "http://127.0.0.1:3080/api/" + method,
    data=json.dumps({
        "type": "client-request", "rpcId": "pnpm-inspect-smoke", "method": method,
        "payload": {"args": {"spec": "pnpm@10.26.2", "options": {"registry": "https://registry.npmjs.org/"}}},
    }).encode(),
    headers={"Content-Type": "application/json", "Origin": "http://127.0.0.1:3080"},
)
with opener.open(request, timeout=60) as response:
    inspection = json.load(response)["result"]
assert inspection["ok"], "Plugin manager package inspection API failed"
assert inspection["value"].get("problem") == "not-a-bundle", "Plugin manager could not fetch npm metadata"
print("PASS: live web plugin manager fetches npm metadata; non-plugin correctly rejected")
method = "subscriptions-keys.status"
request = urllib.request.Request(
    "http://127.0.0.1:3080/api/" + method,
    data=json.dumps({"type": "client-request", "rpcId": "coding-keys-smoke", "method": method, "payload": {}}).encode(),
    headers={"Content-Type": "application/json", "Origin": "http://127.0.0.1:3080"},
)
with opener.open(request, timeout=30) as response:
    keys = json.load(response)["result"]
assert keys["ok"], "Subscription key bridge unavailable"
assert set(keys["value"]["providers"]) == {"qwen", "kimi", "glm"}
for provider in keys["value"]["providers"].values():
    assert "key" not in provider and "apiKey" not in provider, "Status exposes a credential"
print("PASS: Qwen, Kimi and GLM key settings available without returning credentials")
