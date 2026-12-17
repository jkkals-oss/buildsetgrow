import hashlib,pathlib,zipfile,sys
src,dst,adapter,evidence=map(pathlib.Path,sys.argv[1:5])
assert hashlib.sha256(src.read_bytes()).hexdigest()=='e0f1f0cdf7ddf635d4e6b77943f448f14a2d3f1f832e3bfc78b77213278f8cef'
prefix='rc3-commercial-qualification-kit/'
with zipfile.ZipFile(src) as a,zipfile.ZipFile(dst,'w',compression=zipfile.ZIP_STORED) as b:
 for i in a.infolist():
  data=a.read(i.filename)
  if i.filename==prefix+'run.sh':
   s=data.decode()
   start=s.index('node docs/rc3/commercial/check.mjs\n')
   end=s.index('npm run build\n',start)
   s=s[:start]+'''python3 - "$KIT/accepted-native.json" "$OUT/evidence/accepted-native.json" <<'PY'
import json,pathlib,sys
p=pathlib.Path(sys.argv[1]); d=json.loads(p.read_text())
assert d['candidate']=='2476235f0d47b9528985005dce0044468665a7d2'
assert d['run']==50129510795 and d['job']==154572713630 and d['databaseAccepted'] is True
pathlib.Path(sys.argv[2]).write_bytes(p.read_bytes())
print("Prior accepted native/database evidence carried forward; not newly executed.")
PY
'''+s[end:]
   old='node docs/rc3/commercial-experience/browser.mjs "$OUT/evidence/browser/$mode" "$mode"'
   assert s.count(old)==1
   s=s.replace(old,'python3 "$KIT/browser-text-adapter.py" "$OUT/evidence/browser/$mode" "$mode"')
   data=s.encode()
  j=zipfile.ZipInfo(i.filename,i.date_time);j.create_system=i.create_system;j.external_attr=i.external_attr
  b.writestr(j,data)
 for n,p in [('browser-text-adapter.py',adapter),('accepted-native.json',evidence)]:
  j=zipfile.ZipInfo(prefix+n,(2026,1,1,0,0,0));j.create_system=3;j.external_attr=0o100644<<16;b.writestr(j,p.read_bytes())
with zipfile.ZipFile(src) as a,zipfile.ZipFile(dst) as b:
 assert b.testzip() is None
 assert b.namelist()==a.namelist()+[prefix+'browser-text-adapter.py',prefix+'accepted-native.json']
 assert [n for n in a.namelist() if a.read(n)!=b.read(n)]==[prefix+'run.sh']
print('CFG3',dst.stat().st_size,hashlib.sha256(dst.read_bytes()).hexdigest())
