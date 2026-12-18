// Produce the actual QF-01 deterministic report presentation + PDF bytes.
import { writeFileSync } from "node:fs";
import { prepare, version } from "../../shared/assessment/v1/rc3.mjs";
import { makeReportPresentation } from "../../src/68tJ3eibMp2PzUkKstSa7g.frame/components/assessmentReportPresentation.mjs";
import { buildAssessmentPdf } from "../../src/68tJ3eibMp2PzUkKstSa7g.frame/components/assessmentPdf.mjs";

const prepared = JSON.parse(await import('node:fs').then(m => m.readFileSync('qualification/bsg-07/iq06-executable/qf01-prepared.json', 'utf8')));
const req = {
  contractVersion: version,
  assessmentVersion: "1",
  intent: "submit",
  idempotencyKey: prepared.idempotencyKey,
  isSample: false,
  highHoursConfirmed: prepared.confirmed,
  answers: prepared.answers,
};
const p = await prepare(req);
if (p.snapshotDigest !== prepared.claim.snapshot) throw new Error("snapshot drift");
const input = { answers: p.request.answers, results: p.results };
const presentation = makeReportPresentation({
  ...input,
  view: { persistence: "stored", intelligence: "unavailable" },
  context: null,
});
const pdf = buildAssessmentPdf(presentation);
writeFileSync("qualification/bsg-07/iq06-executable/qf01-report.pdf", Buffer.from(pdf));
writeFileSync("qualification/bsg-07/iq06-executable/qf01-report-presentation.json", JSON.stringify({title: presentation.title, stateLabel: presentation.stateLabel, stateNotice: presentation.stateNotice, sections: presentation.sections.map(s=>s.heading)}, null, 2));
console.log("PDF bytes:", pdf.length, "| title:", presentation.title, "| state:", presentation.stateLabel);
