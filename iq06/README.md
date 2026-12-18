# RC3 synthetic IQ-06 • engineering hold

**Historical first assignment consumed.** NO_PRIOR_DISPATCH is no longer true. The initial approval template below cannot be used for another run. No retry or continuation is provided.

Offline receipt check from the root: `python3 -IB iq06/check.py Checks.test_private_wire`. The existing encrypted CMS receipt now checkpoints request.json before sending and response.json before handing the response to the decoder. Decode bodyBase64 only in private custody and verify the byte length and SHA-256. Review records.json for validation diagnostics, identifiers, usage and estimated cost. A checkpoint without final records remains uncertain. Keep every decrypted file private.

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

## Native package revision

The input directory qualification/bsg-07/iq06-executable matches preparation e6f2bc99518371b9d53757c3752b06f723762434 exactly. Integration base cf9cead2d655e86c3b8ec111f91b120a6979bcc1 includes the corrected report boundary and matched frontend. See bindings.json for source identities. The repository's earlier offline-preparation.json belongs to RC1. Use the newly generated prepare.json for RC3.

Run `bash iq06/reproduce.sh` from the extracted root to reproduce all local controls. Results go to a new temporary directory. Compare the rebuilt ZIP with the published ZIP using cmp. No provider credential or remote service is needed. The randomized CMS receipt digest and elapsed timings vary. The preparation report, evaluator report and archive should match byte for byte.

The runner rebuilds all 12 historical preparation checks under groups.preparation. The separate six construction regressions supplement those checks. groups.tests contains 67 native checks and groups.comparisons contains the 48 normalized comparisons. The runner uses the integrated validatedResponse function after decoding. The broker and bridge bound one preflight to 10 seconds and a synthetic POST to 120 seconds. A 12-minute job leaves room to seal evidence. A missing receipt, cancellation, invalid response, missing provider identifier, unknown usage or timeout requires a stop and reconciliation. Local mock tests simulate timeouts without waiting for an actual provider.

### Additional owner bindings

Both inactive templates remain outside .github/workflows. No workflow installation or dispatch is approved. In addition to the earlier bindings, the protected source requires IQ06_APPROVED_TREE for the exact execution commit tree, IQ06_APPROVED_MANIFEST for the SHA-256 of iq06/SOURCES.sha256, IQ06_APPROVED_REQUEST for the first-request SHA-256, IQ06_APPROVED_BUDGET equal to 25 and IQ06_PRIOR_OUTCOME equal to NO_PRIOR_DISPATCH. All approvals must refer to the same run, revision, package and recipient. No authority is conveyed by these files. A future installed workflow changes the tree and requires separate review. Single owner authorization does not establish independent review. The external ledger and protected environment must prevent a replacement authorization after an uncertain outcome. The local exclusive lock alone cannot survive runner loss.

### Qualification dependencies

The initial inherited 110 ms synthetic timing failure remains disclosed even though reruns passed. Verified-client identity remains unwired. Actual Edge packaging, PostgREST, target PostgreSQL compatibility, independent semantic adjudication and hosted controls remain open. Local direct SQL, mock providers and mechanical checks cannot close those gates. Preserve the original backend evidence in supabase/tests/rc3-results.txt and supabase/tests/RC3.md. Thread 1 architectural disposition and Thread 4 independent qualification remain separate from this package.
