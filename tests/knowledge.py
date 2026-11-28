"""Verify a temporary QA profile's persisted dossier without reading other records."""
import json
import os
from pathlib import Path
import sqlite3
import sys
import time

profile_id, marker = int(sys.argv[1]),sys.argv[2]
db=Path(os.environ["LOCALAPPDATA"])/"in.trikaal.desktop"/"trikaal.sqlite3"
deadline=time.monotonic()+12
with sqlite3.connect(db.as_uri()+"?mode=ro",uri=True) as conn:
    while time.monotonic()<deadline:
        row=conn.execute("SELECT k.document,k.markdown FROM knowledge AS k JOIN profiles AS p ON k.profile=p.id WHERE p.id=? AND json_extract(p.payload,'$.group')=?",(profile_id,marker)).fetchone()
        if row:break
        time.sleep(.15)
    else:raise RuntimeError("Synthetic profile knowledge was not created")
    doc=json.loads(row[0])
    assert doc["schema"]==1 and doc["profile"]["id"]==profile_id
    assert len(doc["natal"]["planets"])==12
    assert doc["additional"]["kp"]["utc"]==doc["natal"]["utc"]
    assert len(doc["additional"]["annual"]["cusps"])==12
    topics={item["topic"] for item in doc["sections"]}
    assert {"D60 Shashtiamsha","Numerology Calendar Personal year","Active Vimshottari Pratyantardasha"} <= topics
    assert row[1].startswith("# Tara Example") and "## D9 Navamsha" in row[1]
print("Versioned JSON and Markdown verified for the synthetic profile.")

