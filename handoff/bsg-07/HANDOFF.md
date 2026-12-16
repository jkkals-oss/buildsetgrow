# BSG-07 — First Generation Evidence Handoff (Bolt → Codex)

Baseline: `jkkals-oss/buildsetgrow` @ `45601d3c28dfdcca5a6df2055ab7853f7d84a346`
(branch `engineering/rc3-iq06-native`). Bolt checkpoint Version 16, 2026-12-16 1:52 PM.

## Contents

- `rc3-bolt-changes.patch` — unified diff (vs. baseline commit) of every Bolt
  engineering change: bundling script, gated qualification entry, applied
  migration records, config, evidence artifacts. Apply with
  `git apply rc3-bolt-changes.patch` from a checkout of the baseline commit.
- `source/gated-qualification-index.ts` — the exact staged single-file gated
  qualification bundle (98,395 bytes, SHA-256 below) that produced the one
  authorized generation. This is the packaged `index.ts` (bundled service +
  inlined frozen prompts + QF-01 gate) — the original multi-file source plus
  `docs/rc3/build-bundle.sh` regenerates it deterministically.
- `evidence/` — retained execution evidence (see Limitations).
- `CONTAINMENT.md` — hosted containment confirmation.
- `HANDOFF.md` — this file.

## Artifact digests (SHA-256)

| Artifact | SHA-256 |
|---|---|
| `rc3-bolt-changes.patch` | `c1c55581379b0581c4dfdb2b8ddfa4051889d15f699cf8df90c84e3f3cf74aa3` |
| `source/gated-qualification-index.ts` | `b928b90d2d84c93c94db791867ce25f64754a827a705f5586903245c05d5358f` |
| `evidence/qf01-execution-evidence.json` | `e6f4b78d9142e49a2d1dd509c8edb5ab634e87d3f7c4299fd4f26eb4c96f6307` |
| `evidence/qf01-prepared.json` | `f3ba284f714ae0b25e2a1a1e940620a45387c5a2204ec3706644c53cc97b8009` |
| `evidence/qf01-report.pdf` | `9355351d688eabc0939baf878fa964196609937b65f543884f0d84755223cb07` |

## Known execution record (from hosted `assessment_ai_usage`, authoritative)

- Provider request ID: `req_c92a4766df6441249c1165fb2047eb7a`
- HTTP status: 200; latency ≈ 63.7 s; provider deadline 120 s; zero retries
- Requested & returned model: `gpt-6.3-astra` (reasoning: medium, store: false)
- Input tokens: 2,679 · Output tokens: 3,330 · Reasoning tokens: 0
- Attempt: `4d20c9a0-ed1a-40b1-bfbf-277a4d82a99a` · Assessment: `990cd9c1-9cdd-4101-9cbc-83d820c87592`
- Result: `INVALID_OUTPUT` (validator: accepted v0.1.3, outcome `rejected`)
- Estimated expenditure: not retained; single call at ~6.0k total tokens is far below the $25 checkpoint
- Frozen request bytes verified before dispatch: SHA-256 `015a360b…33e5`

## Evidence limitations (explicit disclosure)

- **The raw OpenAI response body is NOT retained.** The accepted service path
  decodes in memory; on validation failure the body is discarded and only the
  provider identifiers, usage and latency are persisted. No validator diff /
  field-level failure detail beyond the `INVALID_OUTPUT` code exists.
- **The exact outbound HTTP request bytes are NOT retained as a capture.** The
  request was provably a byte-exact reconstruction (frozen prompt + frozen
  input verified before dispatch; `qf01-prepared.json`), and the canonical
  request object remains reconstructible from frozen artifacts, but no wire
  capture was stored.
- The generated intelligence content before rejection is NOT recoverable.
- A transient HTTP capture (`/tmp/qf01-http-evidence.json`) existed at execution
  time and recorded the service's response envelope (deterministic report
  fields, status 200); it did not include the raw provider body and was lost
  with the sandbox session. Not reconstructed.

No missing evidence has been reconstructed or represented as original.

## Excluded by design

No credentials, customer records, or hosted runtime configuration are included.
The patch touches only source, records of applied migrations, and evidence
artifacts already free of sensitive data.
