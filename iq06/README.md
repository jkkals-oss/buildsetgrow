# RC3 synthetic IQ-06 • engineering hold

The archive is self-contained for offline IQ-06 tests. The engineering checkout also contains the website and browser fixtures. Use Linux, Node 24.22.3, Python 3.12, OpenSSL 3.5 with CMS AES-GCM, Git and GNU coreutils. Use an empty work directory and no provider credentials. Run from the extracted root.

```sh
set -eu
sha256sum --strict -c iq06/SOURCES.sha256
out=$(mktemp -d)
node --test iq06/construction.test.mjs
node iq06/runner.mjs --prepare --repo . --out "$out/prepare.json"
node iq06/evaluate.mjs
python3 -IB iq06/check.py
python3 -IB iq06/package.py "$out/IQ06-RC3.zip"
(cd "$out" && sha256sum -c IQ06-RC3.zip.sha256)
```

Preparation recomputes the historical revision and normalizes the accepted sidecar. It verifies 46 fixtures, 68 assignments, 48 isolated comparisons, 51 inherited tests plus 16 commercial tests, the exact first POST body and source blobs. See groups.tests and groups.comparisons in prepare.json. The campaign file includes its final LF. The POST body has no final LF. Never add repeats. Original V8 evidence remains under qualification/bsg-07. The RC1 ZIP and offline files record history. Use only the RC3 commands above. Original runner, broker and scoring sources are traceable through bindings.json. The two runner helper suites each check seven cases.

## Independent review

The evaluator self-test uses fabricated outputs. For separately authorized complete evidence the offline interface is `node iq06/evaluate.mjs evidence.json APPROVED_COMMIT`. Supply manifest, records and comparisons. See campaign-scoring.test.mjs for the review structure. Each record requires reviewerId within review, all 13 rubric decisions, restraint when applicable and 14 explicit review.adjudications entries keyed by the ten IDs in qualification/bsg-05/registers/mandatory-failures.json and four approvedMandatoryFailures in qualification/bsg-05/continuation/bsg-07-rc3/preparation/delta-register.json. Each entry requires boolean failed, rationale and nonempty evidencePaths rooted at /input or /output. review.mandatoryFailures must exactly match failed IDs. Any failure blocks qualification. Each comparison needs both assignments, reviewer, rationale, pass and evidence paths on each side. Thread 4 must authenticate provenance and judge evidence independently. A first receipt cannot qualify the campaign.

## Inactive workflow sources

Both templates target .github/workflows/iq06-rc3.yml only after separate approval. Registration has no permissions or protected job. The protected template is restricted to qualification/iq06-rc3. No workflow is installed by this package. The owner identity is pinned to jkkals-oss. Verify the account and environment restrictions independently before any activation.

The owner must restrict iq06-protected to the exact branch, keep IQ06_OPENAI_API_KEY exclusively in that environment and retain the RSA private key externally. No key is provided. The public certificate is base64 PEM with SHA-256 over PEM bytes. Only ephemeral local test certificates are generated. The job guard uses repository variables IQ06_APPROVED_SHA, IQ06_APPROVED_RUN and IQ06_ACTIVATION. The approved SHA must identify the reviewed execution checkout including the exact protected template at its workflow path. The exact run ID must be independently pinned via IQ06_APPROVED_RUN_ID at the protected environment before releasing the job. Verify that environment variable timing and the owner approval mechanism work in the target repository. Keep execution closed if unavailable.

Bind IQ06_APPROVED_PACKAGE to the deterministic ZIP SHA-256 and IQ06_APPROVED_WORKFLOW to protected.yml SHA-256. Also bind IQ06_AUTHORIZATION_ID, IQ06_RECIPIENT_B64, IQ06_RECIPIENT_SHA and IQ06_OBSERVED_USD. Require a fresh written authorization for the exact source, workflow, model alias, cost basis, run number, run ID and attempt 1. The activation value is APPROVE-QF-01-ONLY. Only the initial observed balance of zero is supported. Check observed provider charges after the first attempt and stop at or above USD 25. Estimates cannot certify billing or enforce an absolute provider-side cap.

Treat the approved run as consumed even on cancellation, missing evidence, timeout or unknown billing. No reruns or continuation. Preserve the encrypted receipt, compare its SHA-256, reconcile provider status and actual spend externally, then revoke the approval. An external owner ledger must fence any new authorization until reconciliation. The runner cannot authorize another assignment. Hosted environment restrictions, evidence recovery, independent review and any later execution require separate authority.
