#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
node bolt/prepare.mjs
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
npx --yes esbuild@0.25.12 bolt/entry.mjs --bundle --platform=neutral --format=esm --outfile="$out/runtime.mjs"
echo "import './runtime.mjs'" >"$out/index.ts"
python3 - "$out" <<'PY'
import zipfile,sys,pathlib
with zipfile.ZipFile('bolt/private.zip','w') as z:
 for file in ['index.ts','runtime.mjs']:
  z.writestr(zipfile.ZipInfo(file), (pathlib.Path(sys.argv[1])/file).read_bytes(),zipfile.ZIP_DEFLATED)
PY
sha256sum bolt/private.zip
