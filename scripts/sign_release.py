# Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
"""Sign a staged portable directory using an externally held Ed25519 PEM key."""
import argparse,hashlib,json,pathlib,subprocess,tempfile
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('directory',type=pathlib.Path)
    p.add_argument('--key',type=pathlib.Path,required=True)
    p.add_argument('--openssl',default='openssl')
    a=p.parse_args();root=a.directory.resolve();key=a.key.resolve()
    if key.is_relative_to(root) or not (root/'trikaal.exe').is_file():
        p.error('Use an external private key and a staged directory containing trikaal.exe')
    public=subprocess.check_output([a.openssl,'pkey','-in',str(key),'-pubout','-outform','DER'])
    if public[:12]!=bytes.fromhex('302a300506032b6570032100') or len(public)!=44:
        p.error('An Ed25519 key is required')
    print('Build-time TRIKAAL_RELEASE_PUBLIC_KEY =',public[-32:].hex())
    files={}
    for f in sorted(root.rglob('*')):
        rel=f.relative_to(root).as_posix()
        if f.is_file() and rel not in ['release.json','release.sig']:
            with f.open('rb') as stream:files[rel]=hashlib.file_digest(stream,'sha256').hexdigest()
    version=json.loads((pathlib.Path(__file__).resolve().parents[1]/'package.json').read_text(encoding='utf8'))['version']
    data={'creator':'Atharv Hatwar','version':version,'files':files}
    with tempfile.TemporaryDirectory() as d:
        manifest=pathlib.Path(d)/'release.json';sig=pathlib.Path(d)/'release.sig'
        manifest.write_bytes((json.dumps(data,sort_keys=True,indent=2)+'\n').encode())
        subprocess.run([a.openssl,'pkeyutl','-sign','-rawin','-inkey',str(key),'-in',str(manifest),'-out',str(sig)],check=True)
        (root/'release.json').write_bytes(manifest.read_bytes());(root/'release.sig').write_bytes(sig.read_bytes())
if __name__=='__main__':main()
