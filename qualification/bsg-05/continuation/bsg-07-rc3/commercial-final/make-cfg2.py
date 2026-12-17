import hashlib, pathlib, sys, zipfile
src,dst,adapter=map(pathlib.Path,sys.argv[1:4])
assert hashlib.sha256(src.read_bytes()).hexdigest()=='65f27b14d18320afa4e63b1f0e9cdc678d17d1663a9f0615bac6fc2030f37d72'
prefix='rc3-commercial-qualification-kit/'
with zipfile.ZipFile(src) as a, zipfile.ZipFile(dst,'w',compression=zipfile.ZIP_STORED) as b:
    for i in a.infolist():
        data=a.read(i.filename)
        if i.filename==prefix+'run.sh':
            old=b'bash docs/rc3/final/db.sh'
            assert data.count(old)==1
            data=data.replace(old,b'python3 "$KIT/rate-window-adapter.py"')
        j=zipfile.ZipInfo(i.filename,i.date_time);j.create_system=i.create_system;j.external_attr=i.external_attr
        b.writestr(j,data)
    j=zipfile.ZipInfo(prefix+'rate-window-adapter.py',(2026,1,1,0,0,0));j.create_system=3;j.external_attr=0o100644<<16
    b.writestr(j,adapter.read_bytes())
with zipfile.ZipFile(src) as a,zipfile.ZipFile(dst) as b:
    assert b.testzip() is None
    assert b.namelist()==a.namelist()+[prefix+'rate-window-adapter.py']
    assert [n for n in a.namelist() if a.read(n)!=b.read(n)]==[prefix+'run.sh']
    for n in [prefix+'run.sh',prefix+'rate-window-adapter.py']:
        print(n,hashlib.sha256(b.read(n)).hexdigest())
print(dst.stat().st_size,hashlib.sha256(dst.read_bytes()).hexdigest())
