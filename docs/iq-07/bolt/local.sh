#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
socket=$(mktemp -d /tmp/iq07-XXXXXX)
initdb -D "$socket" -A trust -E UTF8 --locale=C >/dev/null
pg_ctl -D "$socket" -o "-k $socket -c listen_addresses='' -c shared_preload_libraries=pg_cron -c cron.use_background_workers=on -c cron.database_name=postgres" -l "$socket/log" start
trap 'pg_ctl -D "$socket" stop' EXIT
echo "Disposable socket $socket"
node local.cjs "$socket"
