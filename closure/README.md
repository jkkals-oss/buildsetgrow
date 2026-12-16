# RC3 targeted closure • developer evidence

This commit continues publication 8766b893150da43e22e972918b5a9d70dbf23161. Its only changes over engineering 1375abc15877b32ff72dcdc86d8ffa79d7fb4083 before this correction were nine milestone files. The previous ZIP, logs and source inventory remain under milestone. Verify historical files in their original checkout. The historical authority fixture is available with `git show 1375abc:supabase/tests/authority.cjs`. The inherited 110 ms timing finding remains open.

| Finding | Regression and observed result |
|---|---|
| BE-ARCH-01 | Both report versions passed. Four new single-field mutations retain the original digest and intelligence. Revenue, trajectory, description and challenge changes reject with INVALID_RESPONSE. Production report blob 1c3982be4a3d4aa485399d0a1ffced6aa12bd748 is unchanged. |
| BE-ARCH-02 | Five RC3 cases originally returned legacy envelopes. All 11 envelope checks passed under Node and Deno, including malformed input, historical requests and closed ingress. Deno checked the Edge entry point. Node also passed all six shared RC3 tests. |
| BE-ARCH-03 | PostgreSQL 17.9 passed authority and mixed-version checks. The legacy wrapper rejected absent, empty and five individually incorrect declarations without new assessment or usage rows. After revoking direct v013 access, the exact archived RC2.1 service passed existing recovery, disabled inference, one configured mock and replay. No rollback incompatibility was observed locally. |

The legacy service came from the unchanged 11fbf982b7e2a4e3e346c299267af3c5d95b30e0 archive. Its service blob is 0649245eef7e0f34fdd4eb5cdaa3b294c3d6a7f2. Tests used direct service-role SQL and mocked transport. No managed gateway or deployment was tested.

Only the IQ-06 ZIP required regeneration because it binds both production edits. The 116-entry manifest includes two new test files. Clean extraction passed 6 construction, 7 helper, 67 mechanical, 12 preparation, 48 comparison, 62 evaluator and 11 broker checks. The rebuilt ZIP matched byte for byte. Campaign scope remains 46/68/48 with zero live generations. The evaluator and first-only authorization are unchanged.

## Thread 4 reproduction

Use the repository root with history including 11fbf982, existing npm dependencies, Node 24, pg 8 available to Node, Deno 2, PostgreSQL 17 binaries, Python 3.12, OpenSSL 3.5 and unzip. Run without credentials as an unprivileged user. The SQL harness creates a disposable Unix-socket cluster.

```bash
set -euo pipefail
sha256sum --strict -c closure/SHA256SUMS
node --test supabase/tests/envelopes.test.mjs shared/assessment/v1/rc3.test.mjs
deno check supabase/functions/generate-assessment-recommendations/index.ts
deno test --allow-read=shared supabase/tests/envelopes.test.mjs
bash supabase/tests/closure.sh
(cd closure && sha256sum -c IQ06-RC3.zip.sha256)
dir=$(mktemp -d)
unzip -q closure/IQ06-RC3.zip -d "$dir"
(cd "$dir" && bash iq06/reproduce.sh) | tee "$dir/run.log"
cmp closure/IQ06-RC3.zip "$(awk '/^Results in /{print $3}' "$dir/run.log")/IQ06-RC3.zip"
```

SHA256SUMS covers every tracked file except itself. The inventory compares against publication 8766b893. No browser, PDF, hosted, semantic or managed qualification was repeated. All independent gates and any future authorization remain with their respective owners.
