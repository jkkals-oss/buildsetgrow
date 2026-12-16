# RC3 • Thread 4 handoff

Engineering candidate [cf9cead2d655e86c3b8ec111f91b120a6979bcc1](https://github.com/jkkals-oss/buildsetgrow/tree/cf9cead2d655e86c3b8ec111f91b120a6979bcc1) has tree e916fa6dbecc7b08c931b54f5455a650d9d8cc27. The delivery directory is a separate publication. The candidate itself contains no delivery files.

Verify both ZIPs using `sha256sum -c *.zip.sha256` in this directory. Extract into separate empty directories. From the engineering root verify engineering.sha256 and controls.sha256 using their absolute paths, then follow [engineering reproduction](../docs/rc3/README.md). The standalone IQ06-RC3.zip contains its own [offline instructions](../iq06/README.md), executable inputs, evaluator, broker, inactive templates, manifest and historical archive. No Git history is needed for offline reproduction.

[Revisions](revisions.txt) gives commit and tree pairs. [Dependencies](dependencies.json) identifies upstream revisions, trees and runtime blobs. [Report changes](report-files.tsv) and [integrated changes](integrated-files.tsv) are relative to 8e32014e84af4efffc0af2a914a507609eadc979. [Thread 3 delta](thread3-delta.tsv) compares to 11f9e494a37265f4cec4a16f952d2c724dc91620. Both src and docs/bsg-07 match the latter exactly. [All blobs](git-blobs.tsv) covers the engineering tree. Source files recording earlier results retain their original attribution.

## Developer results

| Check | Observed outcome |
|---|---|
| [Shared contracts](evidence/shared.txt) | 15 passed, including both report versions and forged matching digests |
| [Node service](evidence/node-service.txt) | 32 passed |
| [Deno and disposable PostgreSQL](evidence/allrc.txt) | Edge check, 16 legacy and 16 current service tests, SQL authority, recovery, shared limits, rollback and both integration suites passed. Deadline returned 503 at 25,013 ms |
| [Campaign and mechanical controls](evidence/verified.json) | 46 payloads, 68 planned assignments, 48 isolated comparisons. All 51 inherited and 16 commercial controls passed |
| [Offline package](evidence/verification.txt) | 6 construction tests and 8 broker tests passed. Clean extraction reproduced identical ZIP bytes |
| [Scoring](evidence/scores.json) | 59 synthetic checks passed, including absent and failed decisions for each of 14 mandatory conditions |
| Experience | [15 commercial](evidence/commercial-regression.json), [16 report](evidence/report-integration.json) and [13 PDF](evidence/pdf-regression.json) assertions passed |
| [Build](evidence/build2.txt) and [Chromium](evidence/browser2.txt) | Completed at 1280, 320 and 1024 pixels with synthetic interception. Text extraction succeeded for 16 generated PDFs. No manual visual or accessibility acceptance |

These checks overlap. No provider generation or independent semantic judgment occurred. The receipt hash in the mock log belongs to a disposable encryption test. It is not a campaign receipt. Both ZIP sidecars and all 264 engineering files were checked after extraction.

## Hold

Thread 4 retains independent qualification. Reproduce on the exact tree, review all security gates and provider evidence handling, validate managed runtime behavior separately, and check browser and PDF fidelity. The GitHub environment, owner approval, branch protection, external key custody, billing and durable authorization ledger remain unverified. No workflow installation, dispatch, hosted qualification, production deployment or migration was performed. Even the first synthetic assignment needs separate authorization.
