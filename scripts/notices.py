# Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
"""Inventory locked packages and collect license texts of available build sources."""
import json,tomllib,pathlib,shutil,hashlib
from vendor import REV as SWISS_REVISION
from pathlib import Path
root=Path(__file__).resolve().parents[1]
out=root/'src-tauri/resources/legal';out.mkdir(parents=True,exist_ok=True)
spdx=[]
def entry(name,version,license_,url,sha=''):
    spdx.append(dict(name=name,version=version,license=license_,source=url,checksum=sha))
def copylicenses(folder,target):
    matches=[p for p in folder.glob('*') if p.is_file() and (p.name.lower().startswith(('license','licence','copying','notice','copyright')))]
    if matches:
        target.mkdir(parents=True,exist_ok=True)
        for p in matches:shutil.copyfile(p,target/p.name)
for name,p in json.loads((root/'package-lock.json').read_text(encoding='utf8'))['packages'].items():
    if name:
        entry(name.split('node_modules/')[-1],p['version'],p.get('license','See package'),p.get('resolved',''),p.get('integrity',''))
        copylicenses(root/name,out/'npm'/name.removeprefix('node_modules/'))
registry=next((Path.home()/'.cargo/registry/src').glob('index.crates.io-*'))
for p in tomllib.loads((root/'src-tauri/Cargo.lock').read_text(encoding='utf8'))['package']:
    folder=registry/(p['name']+'-'+p['version']);manifest=folder/'Cargo.toml'
    meta=tomllib.loads(manifest.read_text(encoding='utf8'))['package'] if manifest.exists() else {}
    entry(p['name'],p['version'],meta.get('license','See upstream'),meta.get('repository',p.get('source','local')),p.get('checksum',''))
    copylicenses(folder,out/'cargo'/folder.name)
for key,url,license_,revision in [
    ('swisseph','aloistr/swisseph','AGPL-3.0',SWISS_REVISION),
    ('pyjhora','naturalstupid/PyJHora','AGPL-3.0-or-later','12d4e78b90eacae811fad03bd5937efb42b54131'),
]:
    copylicenses(root/'vendor'/key,out/key);entry(key,revision,license_,'https://github.com/'+url)
entry('llama.cpp','b12777','MIT','https://github.com/ggml-org/llama.cpp')
entry('GeoNames cities15000','snapshot','CC-BY-4.0','https://www.geonames.org/')
(root/'SBOM.json').write_text(json.dumps({'format':'TRIKAAL dependency inventory v1','packages':spdx},indent=2),encoding='utf8')
shutil.copyfile(root/'SBOM.json',out/'SBOM.json')
for name in ['LICENSE','NOTICE','THIRD_PARTY_NOTICES.md','MODEL_LICENSES.md','DATA_SOURCES.md','PRIVACY.md']:
    if (root/name).exists():shutil.copyfile(root/name,out/name)
