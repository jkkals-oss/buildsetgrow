# RC3 experience corrective closeout
Accepted source: 8e32014e84af4efffc0af2a914a507609eadc979. This increment changes qualification artifacts only. Historical evidence at 813ee482ca937c5404f8ec1a8f2960838c08e326 remains separate. See corrective-execution-evidence.json for 12 accepted isolated assertions. Browser additions are unexecuted.

Run from root in existing authorized Node 24 / Chromium / playwright-core environment after hardened report boundary is bound:
```sh
npm ci
node docs/bsg-07/commercial-regression.mjs
node docs/bsg-07/report-integration.mjs
node docs/bsg-07/pdf-regression.mjs
npm run build
mkdir -p /tmp/bsg07-shots
BSG07_SCREENSHOTS=/tmp/bsg07-shots node docs/bsg-07/browser.mjs "$(node docs/rc2/build.mjs)"
```
Inspect captured PDFs with pdftotext and a PDF renderer; check page boundaries, financial amounts, accents, non-Latin code-point substitution, long content and headings. No PDF/UA claim. All transport synthetic, no external requests permitted. COM-EXP-01–20 have source assertions across commercial-regression and browser harness; native execution and independent coverage verification remain outstanding. The existing 100ms all-request observation is a bounded browser assertion, not proof of indefinite zero network. No deployment or hosted workflow.
