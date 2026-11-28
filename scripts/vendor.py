# Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
"""Refresh pinned upstream Swiss Ephemeris sources and date files."""
from pathlib import Path
import concurrent.futures, urllib.request, hashlib, json
ROOT = Path(__file__).resolve().parents[1]
REV = '307a9b6180b086371e15c3730266d37a1891726a'
BASE = f'https://raw.githubusercontent.com/aloistr/swisseph/{REV}/'
names = 'swecl.c swedate.c swehel.c swehouse.c swejpl.c swemmoon.c swemplan.c sweph.c swephlib.c swedate.h swedll.h swehouse.h swejpl.h swemptab.h swenut2000a.h sweodef.h sweph.h swephexp.h swephlib.h LICENSE LICENSE.TXT'.split()
def fetch(name):
    dest = ROOT / ('src-tauri/resources' if name.startswith('ephe/') else 'vendor/swisseph') / name
    dest.parent.mkdir(parents=True,exist_ok=True)
    data = urllib.request.urlopen(BASE+name,timeout=60).read()
    dest.write_bytes(data)
    return name,hashlib.sha256(data).hexdigest()
if __name__ == '__main__':
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        manifest = dict(pool.map(fetch,names+['ephe/sepl_18.se1','ephe/semo_18.se1']))
    (ROOT/'vendor/swisseph/files.json').write_text(json.dumps(manifest,indent=2))
