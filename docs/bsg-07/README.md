# BSG-07 experience provisional handoff
Parent 6eb3858a3686a8a8740f8fa9e400d41141fede16 preserved. Thread 1 RC3 module 04fc494f86684828470f99613e8766a50d996471 remains provisional. Existing intelligence v0.1.2 schema remains provisional. No hosted workflow added.

Run from root in existing approved local qualification environment, Node 24 (RC2 qualification baseline), Chromium /usr/bin/chromium and playwright-core installed:
```sh
npm ci
node docs/bsg-07/commercial-regression.mjs
node docs/bsg-07/pdf-regression.mjs
npm run build
mkdir -p /tmp/bsg07-shots
BSG07_SCREENSHOTS=/tmp/bsg07-shots node docs/bsg-07/browser.mjs "$(node docs/rc2/build.mjs)"
```
The browser harness intercepts all network requests; fixture only. No production endpoint. Existing historical RC2 scripts preserved verbatim; their legacy coordinator fixtures cannot be treated as RC3 results. Browser successor extends historical journey; it is unexecuted. Native tests are unexecuted. See execution-evidence.json for actual isolated checks.

COM-EXP-01–07, 10–13, 18, 20: isolated tests plus applicable browser checks. 08, 14–17, 19: browser assertions. 09: isolated coordinator reset is partial evidence; full commercial-edit invalidation and accessible invalid-option recovery require further browser assertions. No complete 20-control pass claimed.

PDF serializer accepts ONLY a presentation object, not raw answers or transport. Four synthetic fixtures use illustrative state labels, not normative report states. Download component is not mounted on the assessment yet. It uses native button, live status, fixed filename, in-memory Blob/object URL, no network. Standard PDF fonts, WinAnsi with explicit unsupported Unicode escape, bounded input, wrapping and pagination; not tagged PDF and not a PDF/UA claim. Authoritative projection must exclude raw narratives and sensitive data even when inside permitted display strings; serializer cannot determine provenance. Final projection adapter, state mapping, materiality and intelligence reconciliation remain upstream-dependent. Browser download and rendered PDF inspection still required. No report publication/deployment.
