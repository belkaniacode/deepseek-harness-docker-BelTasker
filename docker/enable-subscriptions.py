#!/usr/bin/env python3
"""Enable bundled plugins without replacing user settings or installed BelTasker."""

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
bridge_link = modules / "dsh-plugin-subscription-keys"
if not bridge_link.exists() and not bridge_link.is_symlink():
    bridge_link.symlink_to("/opt/subscription-keys", target_is_directory=True)
manifest = profile / "package.json"
if manifest.exists():
    data = json.loads(manifest.read_text())
else:
    data = {"name": "dsh-profile-web", "private": True, "dependencies": {}, "dsh": {"profile": {"bundles": ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-web-app"]}}}
bundles = data.setdefault("dsh", {}).setdefault("profile", {}).setdefault("bundles", [])
changed = False
for bundle in ("dsh-plugin-subscriptions", "dsh-plugin-subscription-keys"):
    if bundle not in bundles:
        bundles.append(bundle)
        changed = True
# Older live installs use the original package name and the same Cordis entry ID.
# Loading both would duplicate the board, so never replace or add beside one.
beltasker_names = {"dsh-plugin-beltasker", "@local/dsh-project-kanban", "dsh-project-kanban"}
if not any(bundle in beltasker_names - {"dsh-plugin-beltasker"} for bundle in bundles):
    beltasker_link = modules / "dsh-plugin-beltasker"
    if not beltasker_link.exists() and not beltasker_link.is_symlink():
        beltasker_link.symlink_to("/opt/beltasker", target_is_directory=True)
    if "dsh-plugin-beltasker" not in bundles:
        bundles.append("dsh-plugin-beltasker")
        changed = True
if changed:
    with tempfile.NamedTemporaryFile(mode="w", dir=profile, delete=False, encoding="utf-8") as handle:
        temporary = Path(handle.name)
        json.dump(data, handle, indent=2)
        handle.write("\n")
    temporary.replace(manifest)
