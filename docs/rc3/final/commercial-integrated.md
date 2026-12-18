# Integrated commercial successor — HOLD
Source 4fe176465fcd2273dd70123f46f19d2d6792778f; exact-object integration 3edac928f017ba9ac57a0ab69d2b8add28d25f25. No deployment authority. See commercial-integrated-sources.json and commercial-integrated-evidence.json. The old Bolt-RC3-014 package is not this successor.

## Focused native reproduction
Use existing approved Node 24, locked dependencies, Chromium, Playwright Core, PostgreSQL 17/pg 8, Deno and cached pinned esbuild 0.25.12. No credentials. Run from exact checkout.
```sh
npm ci
node docs/rc3/commercial/check.mjs
node docs/rc3/final/check.mjs
node --test docs/rc3/final/eligibility.test.mjs
node shared/assessment/v1/commercial.test.mjs
node docs/rc3/commercial-experience/targeted.mjs
bash docs/rc3/final/db.sh
npm run build
mkdir -p /tmp/bsg-commercial/{omission,whitespace,challenge-only,connected,local}
for mode in omission whitespace challenge-only connected local; do
 node docs/rc3/commercial-experience/browser.mjs /tmp/bsg-commercial/$mode "$mode"
done
```
Disposable DB only: db.sh unsets remote connection vars and starts socket-only cluster. It applies foundation only to that disposable cluster; never reproduce foundation in installed project. db.mjs exercises direct configured RPC denial, no reservation, service provider mock zero calls, historical recovery, budget fallback and shared authority. No real provider.
## Runtime packaging — outstanding
Use pinned cached esbuild and no network. Generate both profiles independently twice in fresh directories, compare bytes, run Deno check and hard-closed verifier. Compare closed runtime and entry to tracked eligibility runtime/entry; investigate any mismatch before package acceptance. Connected build must differ only by the authorized ingress expression; verify with exact textual comparison and existing synthetic connected tests (see docs/rc3/connected/README.md). No production credentials.
```sh
out=$(mktemp -d)
for profile in closed connected; do
 sh docs/rc3/build-bundle.sh "$out/$profile" "$profile"
 sh docs/rc3/build-bundle.sh "$out/$profile-recheck" "$profile"
 cmp "$out/$profile/runtime.mjs" "$out/$profile-recheck/runtime.mjs"
 cmp "$out/$profile/index.ts" "$out/$profile-recheck/index.ts"
 deno check "$out/$profile/index.ts"
done
cmp "$out/closed/runtime.mjs" supabase/functions/generate-assessment-recommendations/runtime.mjs
cmp "$out/closed/index.ts" supabase/functions/generate-assessment-recommendations/index.ts
deno run --no-prompt --allow-read="$out/closed" docs/rc3/verify-bundle.mjs "$out/closed/index.ts"
(cd "$out" && sha256sum closed/{index.ts,runtime.mjs} connected/{index.ts,runtime.mjs} > SHA256SUMS && sha256sum -c SHA256SUMS)
```
Create new package only after these checks plus connected runtime equivalence and targeted tests pass. Include new ordered migration, source and locked frontend, exact profile pairs, reviewed config stanza, release identity, installation instructions and checksums. Verify after fresh extraction. Do not label previous archive as containing new corrections. No package generated in Chat.
## Installation sequence
Follow updated README.md under separate future authorization: 20261218000000 only if outstanding, 20261219000000, 20261220000000. Exact prior metered body is embedded in eligibility migration; source comparison found it byte-for-byte in preceding migration. Native pg_get_functiondef and transactional behavior not yet verified. Disabled ingress/provider/AI, drained claims, preserve historical records and unresolved reservations, service-role grants, no foundation replay, no old unmetered rollback. Keep website local-only until explicit release approval.
