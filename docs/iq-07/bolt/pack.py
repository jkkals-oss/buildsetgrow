"""Create an offline handoff archive. No credentials, database clients or deploy commands."""
from pathlib import Path
from hashlib import sha256
from subprocess import check_output
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

here = Path(__file__).resolve().parent
root = here.parents[2]
rc = '04e916315413fded861d7229f67dd02cd4feeba1'
prep = '09f87f25c100d07173ecbb2a5368e46da0f08101'
files = {}

def source(commit, path):
    return check_output(['git','show',commit+':'+path], cwd=root)

for line in source(prep,'docs/iq-07/SHA256SUMS').decode().splitlines():
    digest, path = line.split()
    if path.startswith(('shared/', 'supabase/functions/', 'supabase/migrations/20261216000000_', 'supabase/config.toml')):
        data = source(rc, path)
        if sha256(data).hexdigest() != digest:
            raise ValueError(path)
        files[path] = data
if len(files)!=10:
    raise ValueError('Incomplete migration or Edge package')
for name in ['01-inspect.sql','02-history.sql','03-check.sql','04-monitor.sql','05-disable.sql','smoke.mjs']:
    path='docs/iq-07/'+name
    files[path]=source(prep,path)
for path in [here/'README.md',here/'results.txt',*here.glob('*.sql')]:
    files[str(path.relative_to(root))]=path.read_bytes()
files['SHA256SUMS']=''.join(sha256(files[p]).hexdigest()+'  '+p+'\n' for p in sorted(files)).encode()
archive=here/'IQ-07B-RC1.zip'
with ZipFile(archive,'w') as z:
    for path in sorted(files):
        z.writestr(ZipInfo(path),files[path],compress_type=ZIP_DEFLATED)
print(sha256(archive.read_bytes()).hexdigest(),archive.name)
