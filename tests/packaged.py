# Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
"""Run the desktop smoke suite against a freshly extracted portable ZIP."""
import argparse
from contextlib import contextmanager
import os
from pathlib import Path
import shutil
import sqlite3
import uuid
import subprocess
import tempfile
import time
import zipfile

ROOT = Path(__file__).resolve().parents[1]


def smoke(exe, webview, upgrade=None):
    # A fresh WebView profile isolates preferences. Port 0 avoids attaching to an
    # existing TRIKAAL window. The native profile test removes its own SQLite row.
    env = dict(os.environ, WEBVIEW2_USER_DATA_FOLDER=str(webview),
               WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS="--remote-debugging-port=0 --remote-debugging-address=127.0.0.1")
    if upgrade:
        env["TRIKAAL_UPGRADE_CHECK"]=upgrade
    marker = "QA " + str(uuid.uuid4())
    env["TRIKAAL_TEST_GROUP"] = marker
    app = subprocess.Popen([exe], cwd=exe.parent, env=env)
    try:
        deadline = time.monotonic() + 60
        while time.monotonic() < deadline:
            if app.poll() is not None:
                raise RuntimeError(f"Packaged app exited during startup ({app.returncode})")
            for endpoint in webview.rglob("DevToolsActivePort"):
                try:
                    lines = endpoint.read_text(encoding="ascii").splitlines()
                except (PermissionError, FileNotFoundError):
                    continue
                if lines and lines[0].isdigit():
                    env["TRIKAAL_TEST_CDP"] = f"http://127.0.0.1:{lines[0]}"
                    subprocess.run(["node", "tests/upgrade.mjs" if upgrade else "tests/desktop.mjs"], cwd=ROOT, env=env,
                                   timeout=1100 if env.get("TRIKAAL_TEST_DATING")=="1" else 600 if env.get("TRIKAAL_TEST_READING")=="1" else 180, check=True)
                    return
            time.sleep(0.2)
        raise TimeoutError("Packaged WebView2 did not expose its local test port")
    finally:
        if app.poll() is None:
            app.terminate()
        app.wait(timeout=15)
        db=Path(os.environ["LOCALAPPDATA"])/"in.trikaal.desktop"/"trikaal.sqlite3"
        if db.is_file():
            with sqlite3.connect(db) as conn:
                conn.execute("PRAGMA foreign_keys=ON")
                conn.execute("PRAGMA secure_delete=ON")
                conn.execute("DELETE FROM profiles WHERE name IN ('Tara Example','Kiran Example') AND json_extract(payload,'$.group')=?", (marker,))


@contextmanager
def test_directory():
    temp = Path(tempfile.mkdtemp(prefix="trikaal-qa-"))
    try:
        yield temp
    finally:
        # WebView2 releases its cache files asynchronously after its host exits.
        deadline = time.monotonic() + 15
        while True:
            try:
                shutil.rmtree(temp)
                break
            except OSError:
                if time.monotonic() >= deadline:
                    raise
                time.sleep(0.25)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("package", type=Path, help="portable ZIP or extracted trikaal.exe")
    parser.add_argument("--upgrade-check",choices=["before","after"])
    args=parser.parse_args()
    package=args.package.resolve()
    with test_directory() as temp:
        if package.suffix.lower() == ".zip":
            with zipfile.ZipFile(package) as archive:
                archive.extractall(temp / "app")
            exe = temp / "app/trikaal.exe"
        elif package.name.lower() == "trikaal.exe":
            exe = package
        else:
            parser.error("Pass the portable ZIP or an extracted trikaal.exe")
        smoke(exe, temp / "webview",args.upgrade_check)
