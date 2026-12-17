import hashlib, pathlib, subprocess, sys, difflib
original = pathlib.Path('docs/rc3/final/db.mjs')
copy = original.with_name('db.rate-window-qualification.mjs')
assert not copy.exists()
raw = original.read_bytes()
assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest() == '53f77bb6abdc1fe93d3834899da48fc7514f3d74'
old = '''  const last = await make();
  const open = await call(last);
  assert.ok(open.claim);'''
new = '''  const admissionState = async () => ({
    config: await sql("select ai_enabled,global_new,global_replay,client_new,client_replay,active_limit,model,max_output_tokens,provider_ms,lifetime_ms,approved_tariff,tariff_until,daily_spending_limit_usd,monthly_spending_limit_usd from assessment_ai_config"),
    rate: await sql("select fresh,count(*)::integer as n from assessment_rate_events where happened>clock_timestamp()-interval '1 minute' group by fresh order by fresh"),
    active: await sql("select count(*)::integer as n from assessment_responses where generation_status in ('pending','generating')"),
    usage: await sql("select request_status,cost_known,actual_cost_usd,reserved_cost_usd,tariff,created_at,finished_at from assessment_ai_usage order by created_at,id"),
  });
  const before = await admissionState();
  console.log(JSON.stringify({case:'rate-window-before',state:before}));
  assert.equal(before.config[0].global_new,30,JSON.stringify(before));
  assert.equal(before.rate.find(r=>r.fresh)?.n,30,JSON.stringify(before));
  const rateDenied = await call(await make());
  console.log(JSON.stringify({case:'rate-window-denial',disposition:rateDenied}));
  assert.deepEqual(rateDenied,{error:'RATE_LIMITED'},JSON.stringify({rateDenied,before}));
  await sql("update assessment_rate_events set happened=happened-interval '61 seconds'");
  const after = await admissionState();
  console.log(JSON.stringify({case:'rate-window-after',state:after}));
  assert.deepEqual(after.rate,[],JSON.stringify(after));
  for(const k of ['config','active','usage']) assert.deepEqual(after[k],before[k],k);
  const last = await make();
  const open = await call(last);
  console.log(JSON.stringify({case:'prior-month-financial-release',disposition:open,state:await admissionState()}));
  assert.ok(open.claim,JSON.stringify({open,state:await admissionState()}));'''
text = raw.decode('utf-8')
assert text.count(old)==1
patched = text.replace(old,new)
# Also expose the last unknown-cost denial without changing its expected result.
old_end = '''  assert.equal(unknown.cost_known, false);
  assert.equal(unknown.actual_cost_usd, null);
  await deny();'''
new_end = '''  console.log(JSON.stringify({case:'unknown-cost-settlement',usage:unknown,state:await admissionState()}));
  assert.equal(unknown.cost_known, false);
  assert.equal(unknown.actual_cost_usd, null);
  const unknownDenied = await call(await make());
  console.log(JSON.stringify({case:'unknown-cost-denial',disposition:unknownDenied,state:await admissionState()}));
  assert.equal(unknownDenied.failure, "AI_UNCONFIGURED", JSON.stringify(unknownDenied));'''
assert patched.count(old_end)==1
patched=patched.replace(old_end,new_end)
shell = pathlib.Path('docs/rc3/final/db.sh').read_text()
assert shell.count('node docs/rc3/final/db.mjs ')==1
shell=shell.replace('node docs/rc3/final/db.mjs ','node docs/rc3/final/db.rate-window-qualification.mjs ')
copy.write_text(patched)
try:
    print('QUALIFICATION_ONLY_DB_COPY_SHA256',hashlib.sha256(copy.read_bytes()).hexdigest(),flush=True)
    print(''.join(difflib.unified_diff(text.splitlines(True),patched.splitlines(True),fromfile=str(original),tofile=str(copy))),flush=True)
    subprocess.run(['node','--check',str(copy)],check=True)
    subprocess.run(['bash','-c',shell],check=True)
finally:
    copy.unlink()
    assert original.read_bytes()==raw
