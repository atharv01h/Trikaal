# Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
"""Materialize a checksum-pinned Windows llama.cpp runtime."""
import hashlib, urllib.request, zipfile, pathlib, shutil
root=pathlib.Path(__file__).resolve().parents[1]
cache=root/'.cache'; cache.mkdir(exist_ok=True)
name='llama-b12777-bin-win-vulkan-x64.zip'
archive=cache/name
if not archive.exists():
    urllib.request.urlretrieve('https://github.com/ggml-org/llama.cpp/releases/download/b12777/'+name, archive)
if hashlib.sha256(archive.read_bytes()).hexdigest()!='0c9cdbb1304c413cc1b28103b62de21cfb9291cdae60bc1a2a859e806ae6fac1':
    raise SystemExit('Runtime checksum mismatch')
dest=root/'src-tauri/resources/inference';dest.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(archive) as z:
    for entry in z.infolist():
        file=pathlib.PurePosixPath(entry.filename).name
        if file.endswith('.dll') or file in ['llama-completion.exe','llama-cli.exe','llama-bench.exe'] or 'license' in file.lower():
            with z.open(entry) as src,(dest/file).open('wb') as dst:
                shutil.copyfileobj(src,dst)
