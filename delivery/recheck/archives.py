"""Compare published archives to Git objects without relying on checkout filters."""
import hashlib
import subprocess
from pathlib import Path
from zipfile import ZipFile

candidate="5a14926f921af74db932f584e69f62018b5b48bc"
tree="e916fa6dbecc7b08c931b54f5455a650d9d8cc27"
def git(*args):
    return subprocess.check_output(["git",*args]).decode().strip()

assert git("rev-parse",candidate+"^{tree}")==tree
assert git("rev-parse","cf9cead2d655e86c3b8ec111f91b120a6979bcc1^{tree}")==tree
source={}
for line in git("ls-tree","-r",candidate).splitlines():
    meta,path=line.split("\t")
    mode,kind,blob=meta.split()
    assert kind=="blob" and mode in ("100644","100755")
    source[path]=blob
for name,digest in [
    ("RC3-engineering.zip","e8bed7cb2a2b2c688ed34473cc0b39c12ca13267fc19239efe39aca463d35f22"),
    ("IQ06-RC3.zip","dc482a2200418cfef4f91feac247e08ce870b154db46e41c68f5c5ab88133a0a")
]:
    path=Path("delivery")/name
    assert hashlib.sha256(path.read_bytes()).hexdigest()==digest
    with ZipFile(path) as archive:
        items=[i.filename for i in archive.infolist() if not i.is_dir()]
        assert len(items)==len(set(items))
        if name.startswith("RC3"):
            assert set(items)==set(source)
        else:
            expected={line.split("  ",1)[1] for line in archive.read("iq06/SOURCES.sha256").decode().splitlines()}
            assert set(items)==expected|{"iq06/SOURCES.sha256"}
        for item in items:
            data=archive.read(item)
            assert hashlib.sha1(f"blob {len(data)}\0".encode()+data).hexdigest()==source[item],item
        print(name,len(items),"exact Git blobs",digest)
