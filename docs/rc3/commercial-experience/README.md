# Commercial experience independent regression handoff
Source checkpoint 3d4f43d40a9a2d7cdf17a97f3b663609c8dd39d5; original parent baa12e440c0db1f6520e1fcd562bc5f759f54b21. Application files unchanged in this increment. The current frontend is interim: title-only legacy concepts are not the final authority.

## Run in existing approved native checkout
Node 24, npm dependencies from lock, existing playwright-core and /usr/bin/chromium. No external requests; browser fixture intercepted locally. Do not use production credentials.
```sh
npm ci
node docs/rc3/commercial-experience/targeted.mjs
npm run build
mkdir -p /tmp/bsg-commercial/{omission,whitespace,challenge-only,connected,local}
for mode in omission whitespace challenge-only connected local; do
 node docs/rc3/commercial-experience/browser.mjs /tmp/bsg-commercial/$mode $mode
done
```
Inspect saved PDFs with pdftotext -layout and a renderer for ranges, hierarchy, omissions and wrapping; compare screenshots at 1400, 390, 1024. Browser tests unexecuted here. No hosted workflow.

## Management integration boundary
Thread 1: replace the temporary hasBusinessDescription implementation in assessmentCommercialPresentation.mjs with the published personalizationEligible(answers) binding (exact path/blob and normalization/error semantics to be confirmed). useLocalAssessment, AssessmentPage pre-submit disclosure/button, descriptionMissing and coordinator submit guard must all consume that same helper. Report omission notice must use the same eligibility determination. Keep local-only omission and explicit local/sample modes. Do not change wire fields or create persistence for omissions. Confirm shared normalized answers are accepted, including whitespace and challenge-only. Preserve reset/fingerprint/operation fences.

Thread 2: consume authoritative reportProjection's diagnostics.commercialObservations and diagnostics.conditionalConsiderations and published reported findings/conditional approach shape. In AssessmentPage replace local commercialObservations(current,growthQuestions) with authoritative projection-derived display data. In AssessmentIntelligence replace results.solutions/explorationTitles and interim approach with projected conditional considerations and conditional approach; retain the pending status, validated personalized hierarchy and no-recommendation state. In assessmentReportPresentation replace commercialObservations and explorationTitles(r.recommendations) fallback paths with those same projected display fields; recommendations remain exclusively personalized. Remove transitional raw-question mapping/title extraction only after upstream exact fields, types, labels, ordering and empty-state semantics are verified. Do not infer shapes or use legacy results.growthOpportunities/results.solutions as final authority. Preserve authoritative report validation, privacy and materiality. Update targeted assertions to match accepted projection rather than interim titles. No shared/backend changes in this branch.
