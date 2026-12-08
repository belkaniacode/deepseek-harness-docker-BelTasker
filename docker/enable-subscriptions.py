#!/usr/bin/env python3
"""Add the image-installed subscription bundle without replacing user settings."""

import json
import os
from pathlib import Path
import tempfile

home = Path(os.environ.get("DSH_HOME", "/data/.dsh"))
profile = home / "profiles" / "web"
profile.mkdir(parents=True, exist_ok=True)
# Out-of-tree bundle imports resolve from the profile, not the CLI install.
modules = profile / "node_modules"
modules.mkdir(exist_ok=True)
plugin_link = modules / "dsh-plugin-subscriptions"
if not plugin_link.exists() and not plugin_link.is_symlink():
    plugin_link.symlink_to("/opt/dsh/node_modules/dsh-plugin-subscriptions", target_is_directory=True)
manifest = profile / "package.json"
if manifest.exists():
    data = json.loads(manifest.read_text())
else:
    data = {"name": "dsh-profile-web", "private": True, "dependencies": {}, "dsh": {"profile": {"bundles": ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-web-app"]}}}
bundles = data.setdefault("dsh", {}).setdefault("profile", {}).setdefault("bundles", [])
if "dsh-plugin-subscriptions" not in bundles:
    bundles.append("dsh-plugin-subscriptions")
    with tempfile.NamedTemporaryFile(mode="w", dir=profile, delete=False, encoding="utf-8") as handle:
        temporary = Path(handle.name)
        json.dump(data, handle, indent=2)
        handle.write("\n")
    temporary.replace(manifest)
