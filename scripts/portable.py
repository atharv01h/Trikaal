# Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
"""Assemble the local Windows x64 development packages after a Tauri build."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DOCUMENTS = ("README.md", "USER_MANUAL.md", "LICENSE", "NOTICE", "FEATURE_COVERAGE.md",
             "KNOWN_LIMITATIONS.md", "CHANGELOG.md", "DATA_SOURCES.md", "PRIVACY.md",
             "THIRD_PARTY_NOTICES.md", "MODEL_LICENSES.md", "resources/branding/trikaal.svg",
             "resources/branding/support-upi.png", "docs/images/kundli.png", "docs/images/numerology.png")


def checksum(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def review_resources():
    base=ROOT/"src-tauri/resources"
    public=set((ROOT/".github/public-files.txt").read_text(encoding="utf8").splitlines())
    with zipfile.ZipFile(ROOT/".cache/llama-b12777-bin-win-vulkan-x64.zip") as runtime:
        runtime_files={Path(v.filename).name:v for v in runtime.infolist() if not v.is_dir()}
        for path in base.rglob("*"):
            if not path.is_file():continue
            rel=path.relative_to(base)
            if path.relative_to(ROOT).as_posix() in public:continue
            if rel.parts[0]=="inference" and len(rel.parts)==2:
                item=runtime_files.get(path.name)
                if item and (path.suffix.lower() in {".exe",".dll"} or "license" in path.name.lower()):
                    with runtime.open(item) as source:
                        if hashlib.file_digest(source,"sha256").hexdigest()==checksum(path):continue
            if rel.parts[0]=="legal":
                if len(rel.parts)==2 and path.name in {"LICENSE","NOTICE","SBOM.json","PRIVACY.md","DATA_SOURCES.md","THIRD_PARTY_NOTICES.md","MODEL_LICENSES.md"}:continue
                if len(rel.parts)>2 and rel.parts[1] in {"cargo","npm","llama.cpp","swisseph","pyjhora"} and any(t in path.name.lower() for t in ("license","licence","notice","copying","copyright","authors")):continue
            raise SystemExit("Unexpected packaging resource: "+str(rel))
    print("Reviewed packaged resources against public data, notices and the pinned inference archive.")


def package():
    native = ROOT / "src-tauri"
    release = native / "target/release"
    config = json.loads((native / "tauri.conf.json").read_text(encoding="utf-8"))
    stem = f"{config['productName']}_{config['version']}_x64"
    installer = release / "bundle/nsis" / f"{stem}-setup.exe"
    archive = f"{config['productName']}-{config['version']}-windows-x64-portable.zip"
    if not installer.is_file():
        raise SystemExit(f"Build the matching NSIS installer first: {installer}")

    files = {"trikaal.exe": release / "trikaal.exe", **{name: ROOT / name for name in DOCUMENTS}}
    # Use the declared resource tree as the inventory. Old files can survive in target/.
    for source in (native / "resources").rglob("*"):
        if source.is_file():
            name = source.relative_to(native).as_posix()
            staged = release / name
            if not staged.is_file() or checksum(source) != checksum(staged):
                raise SystemExit(f"Missing or outdated staged resource: {name}")
            files[name] = staged

    required = ("catalog.json", "cities.tsv", "classical.json", "library.json",
                "inference/llama-completion.exe", "inference/ggml-vulkan.dll",
                "legal/THIRD_PARTY_NOTICES.md", "legal/SBOM.json")
    for name in required:
        if f"resources/{name}" not in files:
            raise SystemExit(f"Missing portable resource: {name}")
    pins = json.loads((ROOT / "vendor/swisseph/files.json").read_text(encoding="utf-8"))
    for name, expected in pins.items():
        if name.startswith("ephe/"):
            path = files.get(f"resources/{name}")
            if path is None or checksum(path) != expected:
                raise SystemExit(f"Missing or incorrect ephemeris: {name}")

    dest = ROOT / "artifacts"
    dest.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest) as tmp:
        staging = Path(tmp)
        with zipfile.ZipFile(staging / archive, "w", zipfile.ZIP_DEFLATED, compresslevel=5) as out:
            for name, path in sorted(files.items()):
                out.write(path, name)
        with zipfile.ZipFile(staging / archive) as result:
            bad = result.testzip()
            if bad:
                raise SystemExit(f"Portable archive failed its CRC check: {bad}")
        shutil.copyfile(installer, staging / installer.name)
        names = (archive, installer.name)
        (staging / "SHA256SUMS.txt").write_text(
            "".join(f"{checksum(staging / name)}  {name}\n" for name in names), encoding="ascii"
        )
        for name in (*names, "SHA256SUMS.txt"):
            (staging / name).replace(dest / name)
            print(dest / name)


if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--review-inputs",action="store_true")
    if parser.parse_args().review_inputs:review_resources()
    else:package()
