# Qualification and release record

Use one restricted record per environment and revision. Attach sanitized references only. Mark each row PASS, FAIL or BLOCKED with observer, UTC, target, revision, expected and observed result, evidence location, owner and disposition. Do not copy real submissions or secrets. A missing result remains open.

## Open tests by execution boundary

| Boundary | Procedure and passing evidence |
|---|---|
| Local and GitHub | Compare candidate SHA, tree, migration hashes and Edge dependency manifest. Inspect final dist, source maps and error responses for credential values using an approved redacting scanner. Confirm no private keys, request bodies or raw capability values in browser storage, analytics, clipboard defaults or URLs. Repeat for the actual hosted bundle. |
| Local synthetic frontend | Test Back, reload and browser cache restoration, edit during submit, unmount, slow completion, double click, 429 cooldown, timeout then manual recovery, stale UUID and changed digest. Verify no automatic resubmit and no cross-context display. Check zero and tied pressure, historical rounding and high-hours reconfirmation. |
| Local adversarial rendering | Exercise inert markup, links, instruction-like prose, long unbroken Unicode text, unknown-only evidence, contradictory answers, dependency cycles and zero-solution restraint. Require text rendering, no navigation or new requests, complete rejection of invalid output and deterministic fallback. Repeat at narrow widths, zoom, keyboard and with assistive technology. Record announcements, visible focus, reading order and contrast. |
| Local and managed test gateway | Use bounded synthetic fixtures. Check invalid UTF-8, duplicate keys, wrong versions, sample flag, extra properties, malformed capability, depth over 24, numeric edge cases and oversized chunked input with missing or misleading length. Require 400/413/415/422 as applicable, no persistence or provider call. Verify exactly 16 KiB request acceptance for otherwise valid input. Test invalid Origin and method, cache headers and redirect handling. |
| Isolated managed database | Confirm actual anon and authenticated REST and SQL denials, column grants, views and function overloads. Use safe synthetic transactions. Expect no data or mutation. Exercise legacy keys, absent, expired, deleted and conflicting records. Reproduce simultaneous identical claims, different keys at active cap, late writes after deletion, expired attempt fencing, counter contention and lost commit acknowledgments. Require one claim and usage row per eligible new assessment, no replay inference, no orphan rows. Use a provider-denied test double only. Never run destructive disposable suites against a managed database. |
| Controlled provider adapter | Test refusal, truncation, interrupted streams, malformed JSON, 256 KiB raw response, 64 KiB output and 96 KiB frontend envelope boundaries. Verify no repair, no retries, minimized inputs, correct provenance and unknown usage distinct from zero. Check reasoning tokens counted once. No live requests. |
| Hosting and privacy | Validate approved domains, redirects, TLS, no external static requests, no tracking or session replay of forms, gateway redaction, role access, log lifetime and incident handling. Confirm processor terms, location, deletion channel, provider retention, backup rotation and restore-time deletion replay. Confirm rights to publish the portrait. |
| Connected successor | Verify disclosures before submission, optional free-text warning, processor and retention statements, no anonymity guarantee, decline and sample isolation, explicit sample-to-real reset. Verify separate editable consultation summary excludes free text, generated prose, capability and assessment IDs. The contact form uses Formspree. Intercept its test submission locally and verify no automatic handoff or unapproved transmission. |
| IQ-06 and independent acceptance | Live provider model access, strict schema, time and cost calibration and the independent 60-generation semantic campaign need separate authorization. No enabled AI release before those decisions. BSG-05 reconciles remaining findings and Management approves the exact final scope. |

## Operator record template

| Required evidence | Reference and decision |
|---|---|
| Workspace, site, DB and function mapping, environment tier, custodian | Pending Bolt |
| Published build, deployment IDs, verified domains and ingress controls | Pending Bolt |
| Ledger versions, drift review, PG major, roles, restore point and rollback owner | Pending Bolt |
| Approved change window and exact artifact hashes | Pending Management |
| Migration transaction and postconditions, effective role denials | Pending authorized execution |
| Bundle manifest, prompt digest, gateway identity and configuration presence | Pending Bolt |
| Synthetic smoke, cleanup, no egress, latency and emergency drill | Pending authorized execution |
| Monitoring owner, retention cadence, first sweep and recovery proof | Pending operations |
| Privacy, accessibility, processor terms, portrait rights, residual risk | Pending owners |
| Successor transport SHA and independent disposition | Pending separate change |
| Go or hold, approver, UTC, approved scope and rollback revision | HOLD |

Reconcile against the [independent remaining gates](https://github.com/jkkals-oss/buildsetgrow/blob/a4fe748d2458203e37c07a8d12df962115fc2080/qualification/bsg-05/continuation/integrated-rc1/final/remaining-gates.json). Keep local, managed, live-provider and production evidence separate.
