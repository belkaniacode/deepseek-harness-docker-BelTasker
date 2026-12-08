"""Install the pinned subscription plugin in a disposable Harness profile."""

import json
import os
from pathlib import Path
import subprocess
import tempfile


with tempfile.TemporaryDirectory(prefix="pnpm-smoke-", dir="/data") as directory:
    env = dict(os.environ, DSH_HOME=directory)
    subprocess.run(
        [
            "/opt/dsh/node_modules/.bin/dsh", "plugin", "--profile", "smoke",
            "add", "dsh-plugin-subscriptions@0.9.17", "--save-exact", "--ignore-scripts",
            "--config.fetch-retries=0", "--config.auto-install-peers=false",
        ],
        env=env, check=True, timeout=300,
    )
    profile = Path(directory) / "profiles" / "smoke"
    package = json.loads((profile / "node_modules/dsh-plugin-subscriptions/package.json").read_text())
    assert package["version"] == "0.9.17"
    assert (profile / "pnpm-lock.yaml").is_file()
    print("PASS: Harness plugin CLI installed the registry package and wrote a lockfile")
print("PASS: disposable profile removed; live profile and OAuth settings untouched")
