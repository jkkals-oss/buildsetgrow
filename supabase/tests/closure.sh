#!/usr/bin/env bash
set -euo pipefail
socket=$(mktemp -d /tmp/bsgXXXXXXXX)
archive=IQ-07B-RC2.1.zip
git show "11fbf982b7e2a4e3e346c299267af3c5d95b30e0:qualification/bsg-05/continuation/integrated-rc2.1/final/$archive" > "$socket/$archive"
(cd "$socket" && echo "c195741f1631242c5403ab3e9b3293993afce215d1ddda69f8c0463d0f901d91  $archive" | sha256sum -c - && unzip -q "$archive" -d historical)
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
node supabase/tests/mixed.cjs "$socket" "$socket/historical"
