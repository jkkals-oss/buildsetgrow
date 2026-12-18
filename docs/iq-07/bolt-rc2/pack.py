"""Reconcile immutable sources and build a deterministic, allowlisted handoff."""
from hashlib import sha256
from pathlib import Path
from subprocess import check_output
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from io import BytesIO
import sys

here = Path(__file__).resolve().parent
root = here.parents[2]
rc = 'b81269d1db2b478e485da52dda8bd3120a71d5f8'
prior = 'c44897225ca933c30959347c5ddee818f2324279'
base = 'docs/iq-07/'
old = base + 'bolt/'
new = base + 'bolt-rc2/'
archive = here/'IQ-07B-RC2.zip'
digest = lambda data: sha256(data).hexdigest()


def source(rev, path):
    return check_output(['git','show',rev+':'+path], cwd=root)


def require(condition, label):
    if not condition:
        raise ValueError(label)


def entries(data):
    with ZipFile(BytesIO(data)) as z:
        require(len(z.namelist()) == len(set(z.namelist())), 'duplicate entries')
        return {p:z.read(p) for p in z.namelist()}


def sums(files):
    return ''.join(f'{digest(files[p])}  {p}\n' for p in sorted(files)).encode()


previous = source(prior, old+'IQ-07B-RC1.zip')
require(digest(previous) == 'fcce366ea2e025ebc161597944ba166dff016b8e06afccd7e20b1c7cb9311647','RC1 checksum')
original = entries(previous)
require(original.pop('SHA256SUMS') == sums(original),'RC1 contents')
manifest = source(rc,'docs/rc2/SHA256SUMS')
files = {}
for line in manifest.decode().splitlines():
    checksum,path = line.split()
    data = source(rc,path)
    require(digest(data)==checksum and data==(root/path).read_bytes(),path)
    if path.startswith(('shared/','supabase/functions/', 'supabase/config.toml',
                        'supabase/migrations/20261216000000_')):
        files[path] = data
require(len(files)==10,'runtime and authority inventory')
for name in ['01-inspect.sql','02-history.sql','03-check.sql','04-monitor.sql','05-disable.sql','smoke.mjs']:
    path=base+name
    files[path]=source(prior,path)
require(set(files)=={p for p in original if not p.startswith(old)},'RC1 payload inventory')
require({p for p in files if files[p]!=original[p]}==
        {'supabase/functions/generate-assessment-recommendations/'+p for p in ('index.ts','service.mjs')},
        'unexpected runtime or migration delta')
files['RC2-SOURCE.sha256']=manifest
for name in ['README.md','results.txt','10-before.sql','15-contact.sql','20-after.sql',
             '30-capability.sql','31-schedule.sql','32-watch.sql','33-unschedule.sql','34-remove.sql']:
    files[new+name]=(here/name).read_bytes()
files['SHA256SUMS']=sums(files)
buffer=BytesIO()
with ZipFile(buffer,'w') as z:
    for path in sorted(files):
        z.writestr(ZipInfo(path),files[path],compress_type=ZIP_DEFLATED)
data=buffer.getvalue()
sidecar=archive.with_suffix('.zip.sha256')
line=f'{digest(data)}  {archive.name}\n'
if sys.argv[1:]==['--check']:
    require(archive.read_bytes()==data and sidecar.read_text()==line,'archive or digest mismatch')
elif not sys.argv[1:]:
    archive.write_bytes(data)
    sidecar.write_text(line)
else:
    raise SystemExit('Use pack.py [--check]')
require(entries(archive.read_bytes())==files,'archive contents')
print(f'{len(files)} entries verified. Only index.ts and service.mjs changed in frozen payload.')
print(line,end='')
