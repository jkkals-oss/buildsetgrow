#!/usr/bin/env bash
set -euo pipefail
# From repo root, with Node 24, pg 8, Deno 2 and PostgreSQL binaries on PATH.
node --check shared/assessment/v1/rc3.mjs
node --test shared/assessment/v1/{contracts,rc3}.test.mjs
for version in 2 3; do
 node shared/intelligence/v0.1.$version/tests.mjs | node -e 'const r=JSON.parse(require("fs").readFileSync(0));console.log("Intelligence checks",r.results.length);require("assert")(r.results.every(x=>x.pass))'
done
deno check supabase/functions/generate-assessment-recommendations/index.ts
deno test --allow-read=shared supabase/tests/service.test.mjs
# The historical deadline fixture supplied a placeholder before prompt pinning.
(cd supabase/tests && sed 's|prompt: "fixture"|prompt: (await import("node:fs")).readFileSync("../../shared/intelligence/v0.1.2/prompt.md","utf8")|' elapsed.mjs | node --input-type=module)
socket=$(mktemp -d /tmp/bsgXXXXXXXX)
initdb -D "$socket/data" -A trust --locale=C -E UTF8 >/dev/null
pg_ctl -D "$socket/data" -l "$socket/log" -o "-k $socket -h ''" start
trap 'pg_ctl -D "$socket/data" -m fast stop; rm -rf -- "$socket"' EXIT
node - "$socket" supabase/migrations/2026121{5,6}*assessment*.sql <<'JS'
const db=new (require('pg').Client)({host:process.argv[2],database:'postgres',user:require('os').userInfo().username});
(async()=>{
 await db.connect();
 await db.query('create role anon;create role authenticated;create role service_role');
 for(const p of process.argv.slice(3))await db.query(require('fs').readFileSync(p,'utf8'));
})().finally(()=>db.end());
JS
node supabase/tests/authority.cjs "$socket"
node supabase/tests/integration.cjs "$socket"
node supabase/tests/mixed.cjs "$socket"
