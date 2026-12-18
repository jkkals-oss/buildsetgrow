#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
rc=04e916315413fded861d7229f67dd02cd4feeba1
test "$(git rev-parse "$rc^{tree}")" = bb39284cfe5be700729792606c3bf81403565858
git diff --exit-code --quiet "$rc" -- . ':(exclude)docs/iq-07'
sha256sum -c docs/iq-07/SHA256SUMS
stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
while read -r sum path; do
 case "$path" in shared/*|supabase/functions/*|supabase/config.toml)
 mkdir -p "$stage/$(dirname "$path")"
 git show "$rc:$path" > "$stage/$path"
 echo "$sum  $stage/$path" | sha256sum -c - >/dev/null;;
 esac
done <docs/iq-07/SHA256SUMS
cd "$stage"
entry=supabase/functions/generate-assessment-recommendations/index.ts
deno check --no-config --cached-only "$entry"
deno run --no-config --cached-only --allow-read=. - <<'JS'
import {service} from './supabase/functions/generate-assessment-recommendations/service.mjs'
const entry=new URL('./supabase/functions/generate-assessment-recommendations/index.ts','file://'+Deno.cwd()+'/')
const url=new URL('../../../shared/intelligence/v0.1.2/prompt.md',entry)
const prompt=await Deno.readTextFile(url)
if(!prompt.startsWith('# BSG-03-PROMPT-v0.1.2'))throw Error('prompt unavailable')
const handler=service({rpc:()=>{throw Error()},prompt,origins:['https://buildsetgrow.com']})
for(const [method,origin,status] of [['OPTIONS','https://buildsetgrow.com',204],['OPTIONS','https://invalid.example',403],['GET',null,405]]){
 const response=await handler(new Request('https://local.invalid/',{method,headers:origin?{origin}:{}}))
 if(response.status!==status||response.headers.get('cache-control')!=='no-store')throw Error('routing')
}
console.log('Offline import, prompt and routing checks passed')
JS
