# Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
"""Capture independent JPL Horizons geocentric apparent ecliptic longitudes."""
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import urllib.parse
import urllib.request

ROOT=Path(__file__).resolve().parents[1]
CODES={"Sun":"10","Moon":"301","Mars":"499","Mercury":"199","Jupiter":"599","Venus":"299","Saturn":"699","Uranus":"799","Neptune":"899","Pluto":"999"}
TRANSITS=["2024-11-03T05:30:00Z","2024-11-03T06:30:00Z","2026-11-27T06:30:00Z"]

def capture(times,bodies):
    output=[{"utc":stamp,"tropical":{}} for stamp in times]
    epochs=[datetime.fromisoformat(s.replace("Z","+00:00")).astimezone(timezone.utc) for s in times]
    jd=" ".join(f"{t.timestamp()/86400+2440587.5:.9f}" for t in epochs)
    for body in bodies:
        query=dict(COMMAND=CODES[body],CENTER="500@399",EPHEM_TYPE="OBSERVER",TLIST=jd,QUANTITIES="31",CSV_FORMAT="YES",OBJ_DATA="NO")
        params={"format":"json",**{k:"'"+v+"'" for k,v in query.items()}}
        url="https://ssd.jpl.nasa.gov/api/horizons.api?"+urllib.parse.urlencode(params)
        with urllib.request.urlopen(url,timeout=45) as response:
            data=json.load(response)
        if "error" in data:raise RuntimeError(data["error"])
        lines=data["result"].split("$$SOE")[1].split("$$EOE")[0].strip().splitlines()
        if len(lines)!=len(epochs):raise ValueError("Unexpected number of Horizons epochs")
        for line,entry,epoch in zip(lines,output,epochs):
            values=line.strip().split(",")
            stamp=datetime.strptime(values[0],"%Y-%b-%d %H:%M:%S.%f").replace(tzinfo=timezone.utc)
            if abs((stamp-epoch).total_seconds())>.01:raise ValueError("Epoch mismatch")
            value=float(values[-3])
            if not 0<=value<360:raise ValueError("Invalid longitude")
            entry["tropical"][body]=value
        print(body,flush=True)
    return output

if __name__=="__main__":
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--transits",action="store_true")
    args=ap.parse_args()
    if args.transits:
        result=capture(TRANSITS,["Sun","Moon","Venus","Jupiter","Saturn"])
        name="horizons-transits.json"
    else:
        result=capture(["2000-01-01T12:00:00Z"],CODES)[0]["tropical"]
        name="horizons.json"
    (ROOT/"tests/fixtures"/name).write_text(json.dumps(result,indent=2)+"\n",encoding="utf8")
