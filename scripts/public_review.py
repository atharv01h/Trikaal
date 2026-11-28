"""Audit the names and contents of a proposed public Git index. Reports paths only."""
import argparse
import re
import subprocess
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
INVENTORY=ROOT/".github/public-files.txt"
SECRET=re.compile(rb"(?:-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|(?:gh[pousr]_|github_pat_|sk-proj-)[A-Za-z0-9_-]{22,}|AKIA[A-Z0-9]{16}|[A-Za-z]:[/\\]Users[/\\][^/\\\s]+[/\\])",re.I)
def git(*args):
    return subprocess.check_output(["git",*args],cwd=ROOT)
def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--workspace",action="store_true",help="inspect allowlisted working files before staging")
    args=ap.parse_args()
    manifest=INVENTORY.read_text(encoding="utf8") if args.workspace else git("show",":.github/public-files.txt").decode("utf8")
    allowed=set(manifest.splitlines())
    command=["ls-files","--cached","-z"]
    if args.workspace:command+=["--others","--exclude-standard"]
    paths=[b.decode() for b in git(*command).split(b"\0") if b]
    if not paths:raise SystemExit("The Git index is empty.")
    issues=[];checked=0;excluded=0
    for path in paths:
        if path not in allowed:
            if not args.workspace:issues.append((path,"outside public inventory"))
            excluded+=1;continue
        data=(ROOT/path).read_bytes() if args.workspace else git("show",":"+path)
        checked+=1
        if b"\0" not in data[:1000] and SECRET.search(data):issues.append((path,"possible credential or private path"))
    for path,label in issues:print(label,path)
    print(f"Reviewed {checked} candidate files. Excluded {excluded}. Findings {len(issues)}.")
    if issues:raise SystemExit(1)
if __name__=="__main__":main()

