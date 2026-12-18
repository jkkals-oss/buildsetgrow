# RC3 engineering handoff

Independent qualification is on hold. No activation, hosted runs, real provider access, managed migration or deployment are part of reproduction.

The baseline is 8e32014. The separate report checkpoint d97ef20 added synchronous SHA-256 verification through @noble/hashes 2.0.1. The integrated report combines 4dd4032 snapshot verification and 31301af version-specific validation. It ignores caller-provided validators and rechecks both versions even when the supplied digests agree. The report blob in shared/assessment/v1/integration.json reflects this reconciliation. Thread 3 owns the unchanged src and docs/bsg-07 trees from 11f9e49. The Edge, migration, rollback and authority implementation come from 31301af. No production timeout change was made.

See iq06/bindings.json for source blobs and component commit-to-tree mappings. The immutable IQ-06 sources under qualification include inherited proposals and historical developer evidence. The frozen normalized campaign supersedes historical proposals. Follow iq06/README.md for dispatch archive reproduction, offline broker and adjudication tests and the authorization boundary. Keep the ZIP separate from the application build.

## Local reproduction from the engineering root

Use a disposable Linux workstation with Node 24.22.3, npm, Deno 2.9.9, Git, PostgreSQL 17.9 binaries on PATH, Chromium 156 at /usr/bin/chromium and Poppler. Start without any production configuration, API keys or linked database. Use an unprivileged account. The SQL script creates its own private Unix socket and temporary data directory. It resets only local synthetic fixtures, exercises rollback and disposes of the cluster.

```bash
set -euo pipefail
npm ci
tools=$(mktemp -d)
npm install --prefix "$tools" --ignore-scripts pg@8.23.1 playwright-core@1.66.0
export NODE_PATH="$tools/node_modules"
bash supabase/tests/rc3.sh
node --test supabase/tests/service.test.mjs supabase/tests/current.test.mjs
node docs/bsg-07/commercial-regression.mjs
node docs/bsg-07/report-integration.mjs
node docs/bsg-07/pdf-regression.mjs
npm run build
mkdir "$tools/shots"
BSG07_SCREENSHOTS="$tools/shots" node docs/bsg-07/browser.mjs "$(node docs/rc2/build.mjs)"
for file in "$tools"/shots/*.pdf; do pdftotext "$file" - >/dev/null; done
```

The mixed SQL test uses direct service-role RPC calls. Deno checks and local mocks do not exercise a managed gateway. Thread 4 should independently verify COM-ENG-01, COM-29 arithmetic, legacy and current persistence across shared limits, production fail-closed ingress, report privacy, visual PDF fidelity and accessibility, stale responses, browser behavior and all IQ-06 security gates. Browser network observations are bounded. No independent semantic judgments or live generations were made. Review the approved campaign and security records in qualification/bsg-05/continuation/bsg-07-rc3/final-preparation. Actual observed spend and evidence custody require external verification.
