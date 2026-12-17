import pathlib,hashlib,sys,subprocess,difflib
original=pathlib.Path('docs/rc3/commercial-experience/browser.mjs')
raw=original.read_bytes()
assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='11ec70a2c70f5d3c277ccc286d9bee932b69ffdc'
s=raw.decode()
old='import { join } from "node:path";'
assert s.count(old)==1
s=s.replace(old,old+'\nimport { execFileSync } from "node:child_process";')
old='const t=bytes.toString("ascii");'
assert s.count(old)==1
s=s.replace(old,'const t=execFileSync("pdftotext",["-layout",join(out,name+".pdf"),"-"],{encoding:"utf8"}).replace(/\\s+/gu," ").trim();')
copy=original.with_name('browser.text-qualification.mjs')
assert not copy.exists()
copy.write_text(s)
try:
 print('QUALIFICATION_BROWSER_COPY_SHA256',hashlib.sha256(copy.read_bytes()).hexdigest(),flush=True)
 print(''.join(difflib.unified_diff(raw.decode().splitlines(True),s.splitlines(True),fromfile=str(original),tofile=str(copy))),flush=True)
 subprocess.run(['node','--check',str(copy)],check=True)
 subprocess.run(['node',str(copy),*sys.argv[1:]],check=True)
finally:
 copy.unlink()
 assert original.read_bytes()==raw
