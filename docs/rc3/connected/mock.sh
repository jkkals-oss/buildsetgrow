#!/bin/sh
# Build only in a disposable staging copy. No deployment or credentials.
set -eu
umask 077
case "${1:-}" in 80000|119000|121000) ;; *) exit 2;; esac
tmp=$(mktemp -d)
f=supabase/functions/generate-assessment-recommendations
mkdir -p "$tmp/docs/rc3/commercial" "$tmp/$f" "$tmp/bolt" "$tmp/supabase/migrations"
cp -r docs/contracts "$tmp/docs/"
cp -r shared "$tmp/shared"
cp docs/rc3/commercial/check.mjs docs/rc3/commercial/request.sha256 "$tmp/docs/rc3/commercial/"
cp docs/rc3/build-bundle.sh "$tmp/docs/rc3/"
cp bolt/assessment.json bolt/request.json bolt/prompt.md "$tmp/bolt/"
cp supabase/migrations/20261218000000_commercial_binding.sql "$tmp/supabase/migrations/"
cp "$f/service.mjs" docs/rc3/connected/delay.mjs "$tmp/$f/"
ln -s "$PWD/node_modules" "$tmp/node_modules"
node - "$1" "$f/source.ts" "$tmp/$f/source.ts" <<'JS'
const fs=require('node:fs')
const [, , ms, src, dest]=process.argv
const entry=fs.readFileSync(src,'utf8')
 .replace('database, responses, service','database, service')
 .replace(/const apiKey = [\s\S]*?;\n/,'')
 .replace('apiKey ? responses(apiKey) : undefined','delayedMock('+ms+')')
if(!entry.includes('provider: delayedMock(')||entry.includes('apiKey'))throw Error('Entry drift')
fs.writeFileSync(dest,'import { delayedMock } from "./delay.mjs";\n'+entry)
JS
sh "$tmp/docs/rc3/build-bundle.sh" "$tmp/mock-only" connected
if grep -Eq 'api\.openai\.com|OPENAI_API_KEY|ASSESSMENT_PROVIDER_ENABLED' "$tmp/mock-only/runtime.mjs"; then exit 1; fi
echo "$tmp/mock-only"
