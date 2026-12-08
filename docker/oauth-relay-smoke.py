"""Probe callback forwarding with local mock listeners, never real OAuth codes."""

import json
from pathlib import Path
import subprocess
import urllib.error
import urllib.request

root = Path(__file__).resolve().parent.parent
mock = r'''
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import sys
import threading

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        expected = "/auth/callback?state=relay-smoke&code=not-a-real-code"
        if self.path != expected:
            self.send_response(400)
            self.end_headers()
            return
        self.send_response(200)
        self.send_header("Content-Type", "text/plain")
        self.end_headers()
        self.wfile.write(b"relay-smoke-ok")

    def log_message(self, *args):
        pass

servers = []
for port in (1455, 1457):
    try:
        server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    except OSError:
        continue  # Do not disturb a login listener already using this port.
    servers.append(server)
    threading.Thread(target=server.serve_forever, daemon=True).start()
print(json.dumps([server.server_port for server in servers]), flush=True)
sys.stdin.read()
for server in servers:
    server.shutdown()
    server.server_close()
'''
process = subprocess.Popen(
    ["docker", "compose", "exec", "-T", "dsh", "python3", "-I", "-c", mock],
    cwd=root, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True,
)
opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
try:
    ports = json.loads(process.stdout.readline())
    if not ports:
        print("SKIP: OAuth ports are busy; existing listeners left untouched")
    for port in ports:
        for host in ("127.0.0.1", "[::1]"):
            base = f"http://{host}:{port}"
            with opener.open(base + "/auth/callback?state=relay-smoke&code=not-a-real-code", timeout=10) as response:
                assert response.status == 200 and response.read() == b"relay-smoke-ok"
            try:
                opener.open(base + "/not-a-callback", timeout=10)
            except urllib.error.HTTPError as error:
                assert error.code == 404
            else:
                raise AssertionError("Non-callback path accepted")
            print(f"PASS: {host}:{port} callback reaches container loopback; other paths blocked")
finally:
    process.stdin.close()
    try:
        code = process.wait(timeout=10)
    except subprocess.TimeoutExpired:
        process.terminate()
        process.wait(timeout=10)
        raise
    assert code == 0, "Callback mock failed"
