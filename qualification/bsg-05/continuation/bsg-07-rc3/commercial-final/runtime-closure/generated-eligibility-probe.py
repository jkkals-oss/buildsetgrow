import pathlib,sys,subprocess,hashlib
p=pathlib.Path('docs/rc3/connected/edge-test.mjs')
s=p.read_text()
assert hashlib.sha1(b'blob '+str(len(p.read_bytes())).encode()+b'\0'+p.read_bytes()).hexdigest()=="7555494059cb2fa3a3e8d1bea33d6a40d7c510d8"
s=s.replace('async function request(site, status, method = "POST") {','async function request(site, status, method = "POST", assessmentBody = assessment) {').replace('JSON.stringify(assessment) : null','JSON.stringify(assessmentBody) : null')
anchor='check(calls === 3, "RPC count");'
assert s.count(anchor)==1
s=s.replace(anchor,anchor+'''
expected = false;
for (const description of [undefined, "", " \\t\\r\\n", "\\u00a0\\u2000\\u2028\\ufeff"]) {
  const answers = {...assessment.answers, businessDescription:description, businessChallenge:"Synthetic challenge"};
  if(description===undefined) delete answers.businessDescription;
  await request(origin,200,"POST",{...assessment,answers,idempotencyKey:"A".repeat(43)});
}
check(calls===7,"four additional deterministic RPC calls, no provider fetch");
console.log("Generated connected runtime eligibility: missing, blank, whitespace and Unicode whitespace all configured=false; only mocked RPC transport");
''')
copy=p.with_name('edge-eligibility-qualification.mjs')
assert not copy.exists()
copy.write_text(s)
try:
 subprocess.run(['deno','run','--no-prompt','--allow-read='+str(pathlib.Path(sys.argv[1]).parent),str(copy),sys.argv[1]],check=True)
finally:
 copy.unlink()
