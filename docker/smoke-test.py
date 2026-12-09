"""Run: docker compose exec -T dsh python3 -I - < docker/smoke-test.py"""

import os
from pathlib import Path
import socket
import subprocess
import tempfile


def check(value, label):
    if not value:
        raise AssertionError(label)
    print("PASS:", label, flush=True)


check(os.getuid() == 1000, "non-root user")
status = Path("/proc/self/status").read_text()
check("CapEff:\t0000000000000000" in status, "capabilities dropped")
check("NoNewPrivs:\t1" in status, "no new privileges")
check("Seccomp:\t2" in status, "seccomp enabled")
check(not Path("/var/run/docker.sock").exists(), "Docker socket absent")
mounts = [line.split() for line in Path("/proc/mounts").read_text().splitlines()]
check(any(m[1] == "/" and "ro" in m[3].split(",") for m in mounts), "read-only root mount")
check(any(m[1] == "/tmp" and "noexec" in m[3].split(",") for m in mounts), "noexec temporary mount")
for directory in ("/workspace", "/data"):
    with tempfile.TemporaryDirectory(dir=directory) as temp:
        target = Path(temp) / "write-test"
        target.write_text("ok")
        check(target.read_text() == "ok", directory + " volume writable")
check(os.environ.get("DSH_TELEMETRY_MODE") == "DISABLED", "telemetry disabled")
check("enabled: false" in Path("/etc/dsh/privacy.patch.yml").read_text(), "session-log upload disabled by overlay")
try:
    with socket.create_connection(("1.1.1.1", 443), timeout=3):
        pass
except OSError:
    print("PASS: direct public internet blocked", flush=True)
else:
    raise AssertionError("direct public internet allowed")
for target in (
    "example.com:443", "127.0.0.1:443", "169.254.169.254:443", "api.deepseek.com:443",
    "registry.npmmirror.com:443", "auth.openai.com:80", "registry.npmjs.org:80",
    "github.com:80", "github.com:22", "github.com.evil.example:443", "unlisted.github.com:443",
    "dashscope.aliyuncs.com:443", "api.moonshot.ai:443", "api.kimi.ai:80",
):
    with socket.create_connection(("egress", 3128), timeout=5) as conn:
        conn.sendall(f"CONNECT {target} HTTP/1.1\r\nHost: {target}\r\n\r\n".encode("ascii"))
        check(b" 403 " in conn.recv(4096).split(b"\r\n", 1)[0], "proxy rejects " + target)
check(subprocess.check_output(["pnpm", "--version"], text=True).strip() == "10.26.2", "image-pinned pnpm available")
store = subprocess.check_output(["pnpm", "store", "path"], text=True).strip()
check(store.startswith("/data/"), "pnpm store uses persistent writable data volume")
for host in (
    "auth.openai.com", "chatgpt.com", "registry.npmjs.org", "github.com", "api.github.com",
    "codeload.github.com", "raw.githubusercontent.com", "coding.dashscope.aliyuncs.com",
    "coding-intl.dashscope.aliyuncs.com", "api.kimi.ai", "api.kimi.com", "api.z.ai",
    "auth.qwen.ai", "api.qwen.ai",
):
    with socket.create_connection(("egress", 3128), timeout=10) as conn:
        conn.settimeout(30)
        target = host + ":443"
        conn.sendall(f"CONNECT {target} HTTP/1.1\r\nHost: {target}\r\n\r\n".encode("ascii"))
        check(b" 200 " in conn.recv(4096).split(b"\r\n", 1)[0], "proxy allows " + target)
print("Isolation checks passed; no subscription credentials or model request used.")
