#!/usr/bin/env python3
"""Print the current local launch URL; treat its token as a password."""

from pathlib import Path
import re
import subprocess
import sys

root = Path(__file__).resolve().parent.parent
result = subprocess.run(
    ["docker", "compose", "logs", "--no-color", "--tail=200", "dsh"],
    cwd=root, capture_output=True, text=True, check=True,
)
urls = re.findall(r"dsh web:\s*(http://127\.0\.0\.1:3080/\S*)", result.stdout)
if not urls:
    print("Launch URL not found. Check: docker compose ps", file=sys.stderr)
    sys.exit(1)
print(urls[-1])
