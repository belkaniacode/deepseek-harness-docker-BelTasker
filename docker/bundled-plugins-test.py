"""Run: python3 -I docker/bundled-plugins-test.py"""

import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

SCRIPT = Path(__file__).with_name("enable-subscriptions.py")
NAME = "dsh-plugin-beltasker"


class BundledPluginsTest(unittest.TestCase):
    def run_startup(self, home):
        subprocess.run(
            ["python3", "-I", str(SCRIPT)],
            env={**os.environ, "DSH_HOME": str(home)}, check=True,
        )
        return json.loads((home / "profiles/web/package.json").read_text())

    def seed(self, home, bundles):
        profile = home / "profiles/web"
        profile.mkdir(parents=True)
        manifest = {"name": "existing", "private": True,
                    "dependencies": {"user-plugin": "file:/data/user-plugin.tgz"},
                    "dsh": {"profile": {"bundles": bundles}}, "custom": {"keep": True}}
        (profile / "package.json").write_text(json.dumps(manifest))
        return manifest

    def test_fresh_profile_and_repeated_start(self):
        with tempfile.TemporaryDirectory() as temporary:
            home = Path(temporary)
            first = self.run_startup(home)
            self.assertIn(NAME, first["dsh"]["profile"]["bundles"])
            link = home / "profiles/web/node_modules" / NAME
            self.assertEqual(os.readlink(link), "/opt/beltasker")
            self.assertEqual(self.run_startup(home), first)

    def test_legacy_installs_are_not_replaced_or_duplicated(self):
        for legacy in ("@local/dsh-project-kanban", "dsh-project-kanban"):
            with self.subTest(legacy=legacy), tempfile.TemporaryDirectory() as temporary:
                home = Path(temporary)
                original = self.seed(home, [legacy])
                current = self.run_startup(home)
                self.assertNotIn(NAME, current["dsh"]["profile"]["bundles"])
                self.assertIn(legacy, current["dsh"]["profile"]["bundles"])
                self.assertEqual(current["dependencies"], original["dependencies"])
                self.assertEqual(current["custom"], original["custom"])
                self.assertFalse((home / "profiles/web/node_modules" / NAME).is_symlink())

    def test_existing_modern_package_is_preserved(self):
        with tempfile.TemporaryDirectory() as temporary:
            home = Path(temporary)
            self.seed(home, [NAME])
            installed = home / "profiles/web/node_modules" / NAME
            installed.mkdir(parents=True)
            marker = installed / "user-version.txt"
            marker.write_text("newer-version")
            self.run_startup(home)
            self.assertFalse(installed.is_symlink())
            self.assertEqual(marker.read_text(), "newer-version")

    def test_missing_modern_link_is_recreated(self):
        with tempfile.TemporaryDirectory() as temporary:
            home = Path(temporary)
            self.seed(home, [NAME])
            self.run_startup(home)
            self.assertEqual(os.readlink(home / "profiles/web/node_modules" / NAME), "/opt/beltasker")


if __name__ == "__main__":
    unittest.main()
