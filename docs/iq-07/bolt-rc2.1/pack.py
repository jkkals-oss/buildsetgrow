"""Offline RC2.1 successor package; never modify or deploy the frozen RC2 ZIP."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from io import BytesIO
from subprocess import check_output
import sys

here = Path(__file__).resolve().parent
root = here.parents[2]
prior = 'c7a1ba7629afb06b80dad6a186064d911c5f6be3'
frozen = 'b81269d1db2b478e485da52dda8bd3120a71d5f8'
runtime = 'supabase/functions/generate-assessment-recommendations/service.mjs'
old_dir = 'docs/iq-07/bolt-rc2/'
new_dir = 'docs/iq-07/bolt-rc2.1/'
archive = here / 'IQ-07B-RC2.1.zip'
def source(rev, path):
    return check_output(['git','show',rev+':'+path],cwd=root)
def digest(data): return sha256(data).hexdigest()
def require(ok, label):
    if not ok: raise ValueError(label)
def sums(files):
    return ''.join(f'{digest(files[p])}  {p}\n' for p in sorted(files)).encode()
def entries(data):
    with ZipFile(BytesIO(data)) as z:
        require(len(z.namelist()) == len(set(z.namelist())), 'duplicate archive paths')
        return {p:z.read(p) for p in z.namelist()}

old = source(prior, old_dir+'IQ-07B-RC2.zip')
require(digest(old)=='350295e5305f80b328b5b1e6473a779e6587d40c16f16bbdd28b104c9eeca6b8','frozen RC2 archive digest')
files = entries(old)
require(files.pop('SHA256SUMS') == sums(files),'frozen RC2 internal checksums')
manifest = source(frozen,'docs/rc2/SHA256SUMS')
require(files['RC2-SOURCE.sha256'] == manifest,'frozen source manifest')
before = source(frozen,runtime)
require(files[runtime] == before,'frozen runtime')
needle = b'fail(503, "INGRESS_DISABLED")'
require(before.count(needle)==1,'unique authorized runtime correction')
after = before.replace(needle,b'fail(503, "SERVICE_UNAVAILABLE")')
require((root/runtime).read_bytes()==after,'exact RC2.1 runtime bytes')
require(check_output(['git','hash-object',str(root/runtime)],cwd=root).decode().strip()=='0649245eef7e0f34fdd4eb5cdaa3b294c3d6a7f2','RC2.1 runtime blob')
rows=[]
for line in manifest.decode().splitlines():
    checksum,path=line.split()
    original=source(frozen,path)
    require(digest(original)==checksum,'frozen '+path)
    expected=after if path==runtime else original
    require((root/path).read_bytes()==expected,'checkout '+path)
    if path in files:
        require(files[path]==original,'archive '+path)
    rows.append(f'{digest(expected)}  {path}\n')
files[runtime]=after
files['RC2.1-SOURCE.sha256']=''.join(rows).encode()
# Historical RC2 instructions and evidence remain byte-identical; successor
# instructions take precedence and are included separately.
files[new_dir+'README.md']=(here/'README.md').read_bytes()
files[new_dir+'entry.mjs']=(here/'entry.mjs').read_bytes()
files['SHA256SUMS']=sums(files)
buffer=BytesIO()
with ZipFile(buffer,'w') as z:
    for path in sorted(files):
        z.writestr(ZipInfo(path),files[path],compress_type=ZIP_DEFLATED)
data=buffer.getvalue()
sidecar=archive.with_suffix('.zip.sha256')
line=f'{digest(data)}  {archive.name}\n'
if sys.argv[1:]==['--check']:
    require(archive.read_bytes()==data and sidecar.read_text()==line,'successor archive mismatch')
elif not sys.argv[1:]:
    require(not archive.exists() and not sidecar.exists(),'refuse overwrite; use --check')
    archive.write_bytes(data)
    sidecar.write_text(line)
else: raise SystemExit('Use pack.py [--check]')
require(entries(archive.read_bytes())==files,'successor archive readback')
print(f'{len(files)-1} internal checksums verified; one runtime expression changed.')
print(line,end='')
