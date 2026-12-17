import hashlib,json,os,pathlib,subprocess,sys
pre,succ,tree,out=sys.argv[1:]
out=pathlib.Path(out)
def git(*args):return subprocess.check_output(['git',*args])
assert git('rev-parse','HEAD').decode().strip()==succ
assert git('rev-parse','HEAD^{tree}').decode().strip()==tree
assert git('rev-parse','HEAD^').decode().strip()==pre
rt='supabase/functions/generate-assessment-recommendations/runtime.mjs'
rec='docs/rc3/final/generated-runtime-reconciliation.json'
changed=git('diff','--name-status',pre,succ).decode().splitlines()
assert sorted(changed)==sorted(['M\t'+rt,'A\t'+rec]),changed
manifest=json.loads(pathlib.Path(rec).read_text())
assert manifest['predecessor']==pre and manifest['predecessorTree']=='f6a04ca2d2c0a44f0e7ddf7a1b5cc7732e3d2e3c'
assert git('rev-parse',pre+':'+rt).decode().strip()==manifest['originalRuntimeBlob']
assert git('rev-parse',succ+':'+rt).decode().strip()==manifest['correctedRuntimeBlob']
records=[]; blobs={}
for entry in git('ls-tree','-r','-z',succ).split(b'\0'):
 if not entry:continue
 meta,p=entry.split(b'\t',1);mode,typ,sha=meta.decode().split();p=os.fsdecode(p)
 assert typ=='blob' and mode in ('100644','100755'),(p,mode,typ)
 data=pathlib.Path(p).read_bytes()
 assert hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()==sha,p
 blobs[p]=sha;records.append((p,mode,sha,hashlib.sha256(data).hexdigest()))
for m,n in [(manifest,23),(json.loads(pathlib.Path('shared/assessment/v1/integration.json').read_text()),19)]:
 assert len(m['files'])==n
 for p,sha in m['files'].items():assert blobs[p]==sha,(p,sha,blobs[p])
old=json.loads(git('show',pre+':docs/rc3/final/commercial-integrated-sources.json'))
assert old['runtime']==manifest['runtime']
old['files'][rt]=manifest['correctedRuntimeBlob']
assert old['files']==manifest['files']
(out/'SOURCE.sha256').write_text(''.join(f'{h}  {p}\n' for p,_,_,h in records))
(out/'SOURCE.git.tsv').write_text('path\tmode\tgit_blob_sha1\tsha256\n'+''.join(f'{p}\t{mode}\t{sha}\t{h}\n' for p,mode,sha,h in records))
print('Exact successor, only generated runtime and additive reconciliation manifest changed; all tracked bytes verified; 23/23 successor and 19/19 authoritative bindings')
