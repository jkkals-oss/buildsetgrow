#!/bin/sh
# Builds a self-contained edge-function bundle for Bolt deployment.
# Inlines the two frozen prompts byte-exactly; verifies digests before emitting.
set -e
cd "$(dirname "$0")/../.."

OUT=/tmp/rc3-bundle
mkdir -p "$OUT"

cd supabase/functions/generate-assessment-recommendations
npx esbuild index.ts --bundle --platform=neutral --format=esm \
  --external:npm:@supabase/supabase-js@2 --outfile="$OUT/index.bundled.ts" >/dev/null
cd ../../..

node - <<'EOF'
const fs = require('fs');
const crypto = require('crypto');

const read = (p) => fs.readFileSync(p);
const blob = (d) =>
  crypto.createHash('sha1').update(Buffer.concat([Buffer.from('blob ' + d.length + '\0'), d])).digest('hex');

const p12 = read('shared/intelligence/v0.1.2/prompt.md');
const p13 = read('shared/intelligence/v0.1.3/prompt.md');
const expected = {
  v012: '29752c21d96a513c3d3a13ac2babae79b8aac219',
  v013: '54e913dbec0b11b13f51fa0c03415e7e4047f3b2',
};
if (blob(p12) !== expected.v012) throw new Error('v0.1.2 prompt digest mismatch');
if (blob(p13) !== expected.v013) throw new Error('v0.1.3 prompt digest mismatch');

let src = fs.readFileSync('/tmp/rc3-bundle/index.bundled.ts', 'utf8');
const lit = (buf) => JSON.stringify(buf.toString('utf8'));

const re12 = /Deno\.readTextFile\(\s*new URL\("\.\.\/\.\.\/\.\.\/shared\/intelligence\/v0\.1\.2\/prompt\.md", import\.meta\.url\)\s*\)\.catch\(\(\) => ""\)/;
const re13 = /Deno\.readTextFile\(\s*new URL\("\.\.\/\.\.\/\.\.\/shared\/intelligence\/v0\.1\.3\/prompt\.md", import\.meta\.url\)\s*\)\.catch\(\(\) => ""\)/;
if (!re12.test(src)) throw new Error('v0.1.2 readTextFile pattern not found');
if (!re13.test(src)) throw new Error('v0.1.3 readTextFile pattern not found');
src = src.replace(re12, lit(p12)).replace(re13, lit(p13));

fs.writeFileSync('/tmp/rc3-bundle/index.ts', src);
console.log('bundle written; inlined prompt digests verified');
EOF
