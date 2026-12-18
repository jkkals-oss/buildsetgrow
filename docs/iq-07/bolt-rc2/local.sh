#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
socket=$(mktemp -d /tmp/iq07-XXXXXX)
initdb -D "$socket" -A trust -E UTF8 --locale=C >/dev/null
zone=UTC
if [[ ${1:-} == wrong-zone ]]; then zone=America/New_York; fi
pg_ctl -D "$socket" -o "-k $socket -c listen_addresses='' -c shared_preload_libraries=pg_cron -c cron.use_background_workers=on -c cron.database_name=postgres -c cron.timezone=$zone" -l "$socket/log" start
trap 'pg_ctl -D "$socket" stop' EXIT
echo "Disposable socket $socket"
if [[ ${1:-} == rehearsal ]]; then node ../rehearse.cjs "$socket"; else node local.cjs "$socket" "${1:-}"; fi
