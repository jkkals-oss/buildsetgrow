#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
if [[ ${1:-} != --isolated ]]; then
  [[ $# == 4 ]] || exit 2
  cfg=$(mktemp -d /tmp/bsg-npm-config-XXXXXXXX)
  trap 'rm -rf -- "$cfg"' EXIT
  touch "$cfg/user.npmrc" "$cfg/global.npmrc"
  chmod 600 "$cfg/user.npmrc" "$cfg/global.npmrc"
  env -i PATH="$PATH" HOME="$HOME" TMPDIR=/tmp CI=true NPM_CONFIG_USERCONFIG="$cfg/user.npmrc" NPM_CONFIG_GLOBALCONFIG="$cfg/global.npmrc" bash "$0" --isolated "$@"
  exit $?
fi
shift
REPO=$(realpath "$1"); OUT=$(realpath -m "$2"); KIT=$(realpath "$3"); SUPPORT=$(realpath "$4")
PRE=2476235f0d47b9528985005dce0044468665a7d2
COMMIT=87817ede55c11fd6b13f3499459251fe06a9bd59
TREE=5cc17167c454f23e32a9619e068774ac1ab0edf4
BASE=baa12e440c0db1f6520e1fcd562bc5f759f54b21
[[ ! -e "$OUT" ]]
mkdir -p "$OUT/evidence/runtime"
exec > >(tee "$OUT/evidence/qualification.log") 2>&1
trap 'echo "QUALIFICATION_STOPPED line=$LINENO status=$?; no release acceptance" >&2' ERR
node --version; npm --version; deno --version
[[ $(node --version) == v24.22.3 ]]
TMP=$(mktemp -d /tmp/bsg-runtime-XXXXXXXX)
trap 'git -C "$REPO" worktree remove --force "$TMP/source" >/dev/null 2>&1 || true; rm -rf "$TMP"' EXIT
git -C "$REPO" -c core.hooksPath=/dev/null worktree add --detach "$TMP/source" "$COMMIT"
cd "$TMP/source"
[[ -z $(git status --porcelain) ]]
python3 "$KIT/verify-runtime-successor.py" "$PRE" "$COMMIT" "$TREE" "$OUT/evidence"
cp "$KIT/accepted-browser-native.json" "$OUT/evidence/"
git show "$PRE:supabase/functions/generate-assessment-recommendations/runtime.mjs" > "$OUT/evidence/runtime/retained-predecessor.mjs"
cp supabase/functions/generate-assessment-recommendations/runtime.mjs "$OUT/evidence/runtime/corrected-tracked.mjs"
npm ci --no-audit --no-fund
[[ $(npm exec --yes --package=esbuild@0.25.12 -- esbuild --version | tail -1) == 0.25.12 ]]
export npm_config_offline=true
mkdir "$TMP/release"
for profile in closed connected; do
  sh docs/rc3/build-bundle.sh "$TMP/release/$profile" "$profile"
  cp "$TMP/release/$profile/runtime.mjs" "$OUT/evidence/runtime/regenerated-$profile.mjs"
  cp "$TMP/release/$profile/index.ts" "$OUT/evidence/runtime/$profile-index.ts"
  sh docs/rc3/build-bundle.sh "$TMP/$profile-recheck" "$profile"
  cmp "$TMP/release/$profile/runtime.mjs" "$TMP/$profile-recheck/runtime.mjs"
  cmp "$TMP/release/$profile/index.ts" "$TMP/$profile-recheck/index.ts"
  deno check "$TMP/release/$profile/index.ts"
done
(cd "$OUT/evidence/runtime"; sha256sum *.mjs *.ts > SHA256SUMS; sha256sum -c SHA256SUMS
  diff -u retained-predecessor.mjs regenerated-closed.mjs > predecessor-to-regenerated.diff || test "$?" = 1
  diff -u corrected-tracked.mjs regenerated-closed.mjs > corrected-to-regenerated.diff || test "$?" = 1
  cat predecessor-to-regenerated.diff
  cat corrected-to-regenerated.diff)
EDGE=supabase/functions/generate-assessment-recommendations
cmp "$TMP/release/closed/runtime.mjs" "$EDGE/runtime.mjs"
cmp "$TMP/release/closed/index.ts" "$EDGE/index.ts"
python3 - "$OUT/evidence/runtime" "$TMP/release" <<'PY'
import pathlib,sys,json,difflib
p=pathlib.Path(sys.argv[1]);r=pathlib.Path(sys.argv[2])
a=(r/'connected/runtime.mjs').read_bytes();b=(r/'closed/runtime.mjs').read_bytes()
needle=b'Deno.env.get("ASSESSMENT_INGRESS_ENABLED") === "true"'
assert a.count(needle)==1 and a.replace(needle,b'false',1)==b
assert (r/'connected/index.ts').read_bytes()==(r/'closed/index.ts').read_bytes()
old=(p/'retained-predecessor.mjs').read_bytes()
stale=b'    "shared/assessment/v1/report.mjs": "0c8e0ca5ed8d7b69d201974da9e9bc0698994de9",'
correct=b'    "shared/assessment/v1/report.mjs": "e24e70974b457e70cc6125149f7cf9cec5cccadd",'
anchor=b'    "docs/contracts/BSG-INTEGRATION-v0.1.4.md": "891c73aad5890d3784d1dbe5f2239984d260095e"'
assert old.count(stale)==1 and old.count(anchor)==1
assert old.replace(stale,correct).replace(anchor,anchor+b',\n    "shared/assessment/v1/commercial.mjs": "de7b49127332b3e52ce8885773ba76e43eb52d87"')==b
(p/'classification.json').write_text(json.dumps({"generatedFormattingOrOrdering":0,"generatedProvenance":["report blob identity updated","commercial module identity added"],"substantiveExecutableChanges":0,"closedMatchesCorrectedTracked":True,"connectedOnlyIngressDifference":True},indent=2)+'\n')
print('Exact native runtime match; only two stale embedded manifest entries; profile ingress expression verified')
PY
deno run --no-prompt --allow-read="$TMP/release/closed" docs/rc3/verify-bundle.mjs "$TMP/release/closed/index.ts"
deno run --no-prompt --allow-read="$TMP/release/closed" "$SUPPORT/closed-probe.mjs" "$TMP/release/closed/index.ts"
deno run --no-prompt --allow-read="$TMP/release/connected" docs/rc3/connected/edge-test.mjs "$TMP/release/connected/runtime.mjs"
# Qualification-only extension: exercise generated connected runtime eligibility without provider transport.
python3 "$KIT/generated-eligibility-probe.py" "$TMP/release/connected/runtime.mjs"
npm run build
cp -a dist "$TMP/release/local-only"
mkdir "$TMP/release/frontend" "$TMP/release/migrations" "$TMP/release/supabase"
git archive HEAD src public shared index.html netlify.toml vite.config.ts package.json package-lock.json docs/rc3/connected/web.mjs docs/rc3/build-bundle.sh docs/rc3/commercial/check.mjs docs/rc3/commercial/request.sha256 supabase/functions/generate-assessment-recommendations/source.ts supabase/functions/generate-assessment-recommendations/service.mjs supabase/migrations/20261218000000_commercial_binding.sql bolt/assessment.json bolt/prompt.md bolt/request.json | tar -x -C "$TMP/release/frontend"
for f in 20261218000000_commercial_binding.sql 20261219000000_ranges_and_budget.sql 20261220000000_personalization_eligibility.sql; do git show "HEAD:supabase/migrations/$f" > "$TMP/release/migrations/$f"; done
git show HEAD:supabase/config.toml > "$TMP/release/supabase/config.toml"
cp "$OUT/evidence/SOURCE.sha256" "$OUT/evidence/SOURCE.git.tsv" "$TMP/release/"
cp docs/rc3/final/generated-runtime-reconciliation.json "$TMP/release/INTEGRATION-SOURCES.json"
cp "$KIT/accepted-browser-native.json" "$TMP/release/QUALIFICATION-PRIOR.json"
cp "$OUT/evidence/runtime/classification.json" "$TMP/release/RUNTIME-RECONCILIATION.json"
python3 "$SUPPORT/prepare-readme.py" docs/rc3/final/README.md "$TMP/release/README.md"
printf '\n## Generated-artifact successor\n\nThe exact release identity is in RELEASE.txt. Only the generated closed runtime manifest entries and additive reconciliation document changed from the accepted integrated predecessor. Native runtime comparison must pass before this package is generated. Original native/database and browser evidence is referenced in QUALIFICATION-PRIOR.json; these suites were not rerun. Managed installation, real model use and activation remain HOLD.\n' >> "$TMP/release/README.md"
printf 'Repository: jkkals-oss/buildsetgrow\nCommit: %s\nTree: %s\nAccepted source predecessor: %s\nOriginal baseline: %s\nQualification: synthetic local scope only; managed installation and activation require separate approval.\n' "$COMMIT" "$TREE" "$PRE" "$BASE" > "$TMP/release/RELEASE.txt"
git diff --exit-code HEAD --
python3 "$SUPPORT/pack-release.py" "$TMP/release" "$OUT/Bolt-RC3-Commercial-${COMMIT:0:7}.zip"
printf 'FOCUSED_RUNTIME_QUALIFICATION_AND_PACKAGE_VERIFICATION_PASSED\n'
