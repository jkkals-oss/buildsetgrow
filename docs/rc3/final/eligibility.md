# Personalization eligibility correction
Parent baa12e440c0db1f6520e1fcd562bc5f759f54b21. The accepted v0.1.4 wire version is unchanged. New direct submissions may omit businessDescription; normalization supplies the existing empty string. Nonempty normalized text is necessary, not proof of meaningful content. The challenge remains optional using its existing empty-string representation. Thread 3 keeps blank-description assessments local, including PDF; do not request transport or display a technical error merely for omission. Direct valid blank submissions retain deterministic storage/fallback, AI_UNCONFIGURED (AI_DISABLED if globally disabled), no claim or reservation. Existing snapshots recover without a new eligibility decision. No new consent or request field.
Apply the additive eligibility migration only after exact metered authority, with AI disabled and claims drained, under separate operator authorization. It preserves all prior migration bytes. No deployment authorized.
## Reproduction (unexecuted native)
From exact checkout, Node 24 and locked dependencies, PostgreSQL 17 and pg 8 already available:
```sh
node --test docs/rc3/final/eligibility.test.mjs
bash docs/rc3/final/db.sh
out=$(mktemp -d)
sh docs/rc3/build-bundle.sh "$out" closed
cmp "$out/runtime.mjs" supabase/functions/generate-assessment-recommendations/runtime.mjs
cmp "$out/index.ts" supabase/functions/generate-assessment-recommendations/index.ts
```
Use the existing pinned esbuild 0.25.12 in an authorized offline/cached environment. Stop on mismatch; do not deploy a manually patched bundle as verified equivalent. Build connected profile separately only under authorization. Historical final source checksum manifest remains at its parent identity; successor delta manifest identifies changed bytes without rewriting historical evidence. Native SQL, Node ESM, bundle regeneration and end-to-end provider mock regressions not executed in Chat. Adapted V8 executed 23 assertions against retrieved bundled pure functions (entrypoint excluded), plus all 65,536 BMP codepoints compared to SQL trim set, zero differences. No actual provider or database calls.
