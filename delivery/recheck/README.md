# Consolidated engineering verification • HOLD

The published engineering/bsg-07-rc3 commit is **5a14926f921af74db932f584e69f62018b5b48bc**. It reconciles the backend checkpoint with cf9cead2d655e86c3b8ec111f91b120a6979bcc1. Both commits have tree **e916fa6dbecc7b08c931b54f5455a650d9d8cc27**. This evidence branch extends the separate 23ba71c delivery. It is outside the candidate. Use the [original archives and manifests](../) unchanged. The engineering ZIP was produced from cf9cead. Its entire file set matches the merged candidate. A future authorization must explicitly name the execution revision. Identical trees alone do not confer approval.

The report module is 1c3982be4a3d4aa485399d0a1ffced6aa12bd748, authority is c08cd8794bfaa6f882d1c555ee1c53a5d7bdd05b and integration.json is 5a5bd10252a05daaa56a9b26d855dbef7a96c3b7. These supersede the interim 4dd4032 report. Thread 3 src and docs/bsg-07 match 11f9e494a37265f4cec4a16f952d2c724dc91620 exactly. Edge and migrations match 31301af555c86509bff7f6f82d6fc0c0af0313ff. All six executable inputs match e6f2bc99518371b9d53757c3752b06f723762434. Historical registers, findings and RC2.1 archive in history are unchanged copies from 66be2232819965bb60d25147b03be55e1adc1fd5. The candidate retains the independent crosswalk, commercial delta and final preparation gates.

## Reproduction

Follow docs/rc3/README.md and iq06/README.md. For the supplementary checks below use this evidence checkout, with both engineering commits available to Git. No network, inference or database credentials are needed.

```sh
python3 -IB delivery/recheck/archives.py
node delivery/recheck/verify.mjs
node --test delivery/recheck/native.test.mjs
deno run --no-config --no-lock --allow-read=shared,supabase delivery/recheck/ingress.mjs
python3 -IB delivery/recheck/pdf_bounds.py "$BSG07_SCREENSHOTS"
```

The first archive comparison counted directory entries. The verifier now compares files, checks for duplicate paths and verifies both pinned ZIP digests. The standalone IQ-06 extraction passed six construction cases, 59 evaluator checks and eight broker checks. The rebuilt ZIP matched byte for byte. The independent supplemental construction assertions cover the 12 historical cases. No generation was dispatched.

## Local results and limits

The tests ran on the cf9cead checkout using Node 24.22.3, Deno 2.9.9 and disposable socket-only PostgreSQL 17.12. The Node and Deno service suites each passed 32 checks in isolation. In an initial concurrent run with browser builds, five Node and one Deno short-clock assertions missed expected stages. The 110 ms tests remain sensitive to scheduling. No deadlines changed. The separate overall deadline probe returned 503 at 25,006 ms. The SQL suites passed including populated historical recovery, mixed limits and rollback. See [backend log](logs/isolated-sql).

The preserved RC2 native test assumes a legacy request and a placeholder prompt. The supplemental copy updates the prompt fixture, version-aware preparation and response version only. It passed seven checks. The ingress probe verified 63 denials without body reads or fetches. The initial concurrent browser start lacked dist/index.html. After the production build, all three synthetic browser widths passed. Poppler extracted 38 pages from 16 PDFs with word boxes within page bounds. This does not certify visual fidelity, accessibility, semantic correctness or data redaction.

No workflow was installed. No hosted qualification, production changes, managed migration, paid resources or live provider calls. All independent gates remain with Thread 4. Protected branch configuration, exact owner authorization, encrypted evidence custody, external run fencing, observed spend and managed runtime behavior still require separate verification.
