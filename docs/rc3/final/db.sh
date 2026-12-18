#!/usr/bin/env bash
# Local disposable PostgreSQL only. Run from the repository root.
set -eu
umask 077
unset PGHOST PGHOSTADDR PGPORT PGSERVICE PGDATABASE PGPASSWORD
sock=$(mktemp -d /tmp/dbXXXXXXXX)
initdb -D "$sock/data" -A trust --locale=C -E UTF8 >/dev/null
pg_ctl -D "$sock/data" -l "$sock/log" -o "-k $sock -h ''" start
trap 'pg_ctl -D "$sock/data" stop' EXIT
node docs/rc3/final/db.mjs "$sock" supabase/migrations/*{infrastructure,authority,v013,binding,budget,eligibility}.sql
