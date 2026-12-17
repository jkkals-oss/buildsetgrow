#!/bin/sh
# Builds a self-contained edge-function bundle for Bolt deployment.
# Inlines the three versioned prompts byte-exactly; verifies digests before emitting.
set -e
cd "$(dirname "$0")/../.."

OUT=${1:-$(mktemp -d)}
TEMP=$(mktemp)
trap 'rm -f "$TEMP"' EXIT
PROFILE=${2:-closed}
case "$PROFILE" in closed|connected) ;; *) exit 2 ;; esac
export OUT TEMP PROFILE
mkdir -p "$OUT"

node docs/rc3/commercial/check.mjs
npx --yes esbuild@0.25.12 supabase/functions/generate-assessment-recommendations/source.ts --bundle --platform=neutral --format=esm \
  --outfile="$TEMP" >/dev/null


node - <<'EOF'
const fs = require('fs');
const crypto = require('crypto');

const read = (p) => fs.readFileSync(p);
const blob = (d) =>
  crypto.createHash('sha1').update(Buffer.concat([Buffer.from('blob ' + d.length + '\0'), d])).digest('hex');

const p12 = read('shared/intelligence/v0.1.2/prompt.md');
const p13 = read('shared/intelligence/v0.1.3/prompt.md');
const p14=read('shared/intelligence/v0.1.4/prompt.md');
if(blob(p14)!==JSON.parse(read('shared/assessment/v1/integration.json')).runtime['0.1.4'].promptBlob)throw Error('range prompt digest mismatch');
const expected = {
  v012: '29752c21d96a513c3d3a13ac2babae79b8aac219',
  v013: 'b4399ded548a129cbe29f71918a42d94ebefc5d8',
};
if (blob(p12) !== expected.v012) throw new Error('v0.1.2 prompt digest mismatch');
if (blob(p13) !== expected.v013) throw new Error('v0.1.3 prompt digest mismatch');

let src = fs.readFileSync(process.env.TEMP, 'utf8');
const lit = (buf) => JSON.stringify(buf.toString('utf8'));

const re12 = /Deno\.readTextFile\(\s*new URL\("\.\.\/\.\.\/\.\.\/shared\/intelligence\/v0\.1\.2\/prompt\.md", import\.meta\.url\)\s*\)\.catch\(\(\) => ""\)/;
const re13 = /Deno\.readTextFile\(\s*new URL\("\.\.\/\.\.\/\.\.\/shared\/intelligence\/v0\.1\.3\/prompt\.md", import\.meta\.url\)\s*\)\.catch\(\(\) => ""\)/;
const re14=new RegExp(re13.source.replace("3\\/prompt","4\\/prompt"));
if (!re12.test(src)) throw new Error('v0.1.2 readTextFile pattern not found');
if (!re13.test(src)) throw new Error('v0.1.3 readTextFile pattern not found');
src = src.replace(re12, () => lit(p12)).replace(re13, () => lit(p13)).replace(re14,()=>lit(p14));

const ingress = 'Deno.env.get("ASSESSMENT_INGRESS_ENABLED") === "true"';
if (!src.includes(ingress)) throw Error("unknown ingress configuration");
if (process.env.PROFILE === 'closed') src = src.replace(ingress, 'false');
if (/Deno\.readTextFile|GATE_ANSWERS_SHA|privateHandle|^import\s/m.test(src)) throw Error("non-standalone or gated entry");
for (const prompt of [p12,p13,p14]) if (!src.includes(lit(prompt))) throw Error("prompt bytes");
fs.writeFileSync(process.env.OUT+'/runtime.mjs', src);
fs.writeFileSync(process.env.OUT+'/index.ts', 'import "./runtime.mjs";\n');
console.log(process.env.PROFILE+' bundle:', process.env.OUT+'/index.ts');
EOF
