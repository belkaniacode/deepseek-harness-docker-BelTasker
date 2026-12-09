"""Scan the Git index, or outgoing history: python3 -I docker/check-publication.py [BASE..HEAD].

Reports paths and rule names only, never matched credentials. This is a local
pattern check, not a guarantee that every possible secret format is detected.
"""

import re
import subprocess
import sys

RULES = {
    "Google OAuth client": rb"\b[0-9]{6,}-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com\b",
    "Google OAuth secret": rb"\bGOCSPX-[A-Za-z0-9_-]{10,}",
    "Google API key": rb"\bAIza[A-Za-z0-9_-]{30,}",
    "GitHub token": rb"\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})",
    "provider API key": rb"\bsk-(?:proj-|ant-|sp-)[A-Za-z0-9_-]{30,}",
    "private key": rb"-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----",
    "JWT": rb"\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}",
    "AWS access key": rb"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b",
    "private home path": rb"/home/[A-Za-z0-9._-]+/",
}
PRIVATE_PARTS = {".dsh", ".codex", ".claude", "node_modules", ".npmrc", "auth.json", "credentials.json"}


def git(*args):
    return subprocess.check_output(["git", *args])


def scan(ref=None):
    if ref:
        entries = git("ls-tree", "-r", "-z", ref).split(b"\0")
    else:
        entries = git("ls-files", "--stage", "-z").split(b"\0")
    count = 0
    errors = []
    for entry in entries:
        if not entry:
            continue
        metadata, raw_path = entry.split(b"\t", 1)
        fields = metadata.split()
        oid = fields[2] if ref else fields[1]
        if ref and fields[1] != b"blob":
            continue
        path = raw_path.decode("utf-8", "replace")
        parts = path.split("/")
        if (set(parts) & PRIVATE_PARTS or parts[0] in {"data", "workspace", "backups"}
                or parts[-1] in {"compose.override.yaml", "compose.override.yml"}
                or (parts[-1].startswith(".env") and not parts[-1].endswith(".example"))
                or path.endswith((".tgz", ".p12", ".pfx", ".key", ".pem"))):
            errors.append((path, "private data path"))
        data = git("cat-file", "blob", oid.decode())
        count += 1
        for label, pattern in RULES.items():
            if re.search(pattern, data):
                errors.append((path, label))
    for path, label in errors:
        print(f"FAIL: {path}: {label} (value withheld)")
    return count, len(errors)


if __name__ == "__main__":
    refs = git("rev-list", sys.argv[1]).decode().splitlines() if len(sys.argv) > 1 else [None]
    failures = 0
    for ref in refs:
        count, errors = scan(ref)
        failures += errors
        print(f"Checked {count} files in {ref[:12] if ref else 'Git index'}: {errors} finding(s)")
    sys.exit(bool(failures))
