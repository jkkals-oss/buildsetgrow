#!/usr/bin/env bash
# Local disposable PostgreSQL only. Run from the repository root.
set -eu
umask 077
unset PGHOST PGHOSTADDR PGPORT PGSERVICE PGDATABASE PGPASSWORD
sock=$(mktemp -d /tmp/dbXXXXXXXX)
initdb -D "$sock/data" -A trust --locale=C -E UTF8 >/dev/null
pg_ctl -D "$sock/data" -l "$sock/log" -o "-k $sock -h ''" start
trap 'pg_ctl -D "$sock/data" stop' EXIT
node - "$sock" supabase/migrations/*{infrastructure,authority,v013,binding}.sql <<'JS'
const c=new (require('pg').Client)({host:process.argv[2],database:'postgres',user:require('os').userInfo().username});
(async()=>{await c.connect();await c.query('create role service_role;create role authenticated;create role anon;');for(const p of process.argv.slice(3))await c.query(require('fs').readFileSync(p,'utf8'));await c.query("update assessment_ai_config set provider_ms=120000,lifetime_ms=135000 where id=1 and not ai_enabled");await c.end()})()
JS
# Run inherited checks in a temporary sibling with the rate assertion
# before the long delay, while the original one-minute limit still applies.
testfile=$(mktemp supabase/tests/heldXXXXXX.cjs)
trap 'unlink "$testfile"; pg_ctl -D "$sock/data" stop' EXIT
node - "$testfile" <<'JS'
const fs=require('node:fs')
const src=fs.readFileSync('supabase/tests/current.cjs','utf8')
const rate=src.split('\n').find(s=>s.includes('status, 429'))
if(!rate || !src.includes('  release.resolve();') || !src.includes('service({ rpc, provider,'))throw Error('test drift')
fs.writeFileSync(process.argv[2],src.replace(rate,'')
 .replace('service({ rpc, provider,','service({ rpc, provider, overallMs:145000,')
 .replace('  release.resolve();',rate+'\n  await new Promise(r=>setTimeout(r,80000));\n  release.resolve();'))
JS
node "$testfile" "$sock"
