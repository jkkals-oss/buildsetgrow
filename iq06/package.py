"""Recreate the dispatch archive from the reviewed manifest, without Git history."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile, ZipInfo
import sys

ROOT = Path(__file__).resolve().parent.parent
SOURCE = "iq06/SOURCES.sha256"

def archive():
    stream = BytesIO()
    manifest = (ROOT / SOURCE).read_bytes()
    entries = [line.split("  ", 1) for line in manifest.decode().splitlines()]
    entries.append((sha256(manifest).hexdigest(), SOURCE))
    with ZipFile(stream, "w") as target:
        for digest, name in entries:
            path = ROOT / name
            if path.is_symlink() or not path.resolve().is_relative_to(ROOT):
                raise ValueError("invalid path")
            data = path.read_bytes()
            if sha256(data).hexdigest() != digest:
                raise ValueError(name)
            info = ZipInfo(name)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            target.writestr(info, data)
    return stream.getvalue()

if __name__ == "__main__":
    data = archive()
    dest = Path(sys.argv[1])
    dest.write_bytes(data)
    Path(str(dest)+".sha256").write_text(sha256(data).hexdigest()+"  "+dest.name+"\n")
