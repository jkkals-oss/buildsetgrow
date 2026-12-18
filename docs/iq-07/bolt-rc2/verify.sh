#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
tool=$PWD
(cd ../bolt && sha256sum -c IQ-07B-RC1.zip.sha256)
python3 pack.py --check
sha256sum -c IQ-07B-RC2.zip.sha256
stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
python3 -m zipfile -e IQ-07B-RC2.zip "$stage"
cd "$stage"
sha256sum -c SHA256SUMS
entry=supabase/functions/generate-assessment-recommendations/index.ts
deno check --no-config --cached-only "$entry"
deno run --no-config --cached-only --allow-read=. "$tool/entry.mjs"
