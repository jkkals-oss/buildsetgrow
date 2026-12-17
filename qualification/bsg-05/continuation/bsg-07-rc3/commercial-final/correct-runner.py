import sys,zipfile,hashlib,pathlib
src,dst=map(pathlib.Path,sys.argv[1:3]); assert hashlib.sha256(src.read_bytes()).hexdigest()=='0c3c56210440fdfff5c3817c2f43c78a3a9b717b46c34394b097a30d9744d71a'
old=b'  exec env -i PATH="$PATH" HOME="$HOME" TMPDIR=/tmp CI=true NPM_CONFIG_USERCONFIG=/dev/null NPM_CONFIG_GLOBALCONFIG=/dev/null bash "$0" --isolated "$1" "$2"'
new=b'''  cfg=$(mktemp -d /tmp/bsg-npm-config-XXXXXXXX)
  trap 'rm -rf -- "$cfg"' EXIT
  touch "$cfg/user.npmrc" "$cfg/global.npmrc"
  chmod 600 "$cfg/user.npmrc" "$cfg/global.npmrc"
  env -i PATH="$PATH" HOME="$HOME" TMPDIR=/tmp CI=true NPM_CONFIG_USERCONFIG="$cfg/user.npmrc" NPM_CONFIG_GLOBALCONFIG="$cfg/global.npmrc" bash "$0" --isolated "$1" "$2"
  exit $?'''
# ZIP_STORED ensures output byte identity independent of zlib version.
with zipfile.ZipFile(src) as a, zipfile.ZipFile(dst,'w',compression=zipfile.ZIP_STORED) as b:
    for i in a.infolist():
        data=a.read(i.filename)
        if i.filename.endswith('/run.sh'):
            assert data.count(old)==1
            data=data.replace(old,new)
        j=zipfile.ZipInfo(i.filename,i.date_time); j.create_system=i.create_system;j.external_attr=i.external_attr
        b.writestr(j,data)
with zipfile.ZipFile(src) as a,zipfile.ZipFile(dst) as b:
    assert a.namelist()==b.namelist() and b.testzip() is None
    changes=[n for n in a.namelist() if a.read(n)!=b.read(n)]
    assert changes==['rc3-commercial-qualification-kit/run.sh']
    for n in changes: print(n,hashlib.sha256(a.read(n)).hexdigest(),hashlib.sha256(b.read(n)).hexdigest())
print(dst.stat().st_size,hashlib.sha256(dst.read_bytes()).hexdigest())
