# Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
"""Prepare offline city coordinates under the GeoNames CC BY 4.0 license."""
from pathlib import Path
import urllib.request,zipfile,csv
root=Path(__file__).resolve().parents[1];cache=root/'.cache';cache.mkdir(exist_ok=True)
p=cache/'cities15000.zip'
if not p.exists():urllib.request.urlretrieve('https://download.geonames.org/export/dump/cities15000.zip',p)
with zipfile.ZipFile(p) as z, (root/'src-tauri/resources/cities.tsv').open('w',encoding='utf-8',newline='') as dest:
    rows=[]
    for line in z.read('cities15000.txt').decode().splitlines():
        f=line.split('\t')
        rows.append((int(f[14] or 0),[f[1],f[2],f[8],f[4],f[5],f[17]]))
    for _,row in sorted(rows,reverse=True):dest.write('\t'.join(row)+'\n')
