#!/usr/bin/env bash
set -euo pipefail
umask 077
unset OPENAI_API_KEY IQ06_OPENAI_API_KEY
out=$(mktemp -d)
echo "Results in $out"
node --version
python3 --version
openssl version
sha256sum --strict -c iq06/SOURCES.sha256 > "$out/integrity.txt"
wc -l "$out/integrity.txt"
node --test iq06/construction.test.mjs
node iq06/runner.mjs --self-test
node iq06/runner.mjs --prepare --repo . --out "$out/prepare.json"
node iq06/evaluate.mjs > "$out/scores.json"
node - "$out" <<'JS'
const assert=require("node:assert/strict"),dir=process.argv[2];
const p=require(dir+"/prepare.json"),s=require(dir+"/scores.json");
assert.deepEqual([p.fixtureCount,p.generationCount,p.comparisonCount,p.actualGenerations],[46,68,48,0]);
for(const [key,n] of Object.entries({tests:67,preparation:12,comparisons:48})){
 const controls=p.groups[key];
 assert.equal(controls.length,n);
 assert(controls.every(c=>c.pass===true));
 console.log(key,n,"passed");
}
assert.equal(s.passed,62);
assert.equal(s.total,s.passed);
assert.equal(s.qualificationEligible,false);
console.log("scoring",s.passed,"passed");
console.log("campaign",p.campaignSHA256);
console.log("first",p.firstRequestSHA256);
JS
python3 -IB iq06/check.py -v
python3 -IB iq06/package.py "$out/IQ06-RC3.zip"
(cd "$out" && sha256sum --strict -c IQ06-RC3.zip.sha256)
