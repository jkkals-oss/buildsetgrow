import { readFileSync } from "node:fs";
import {
  version,
  prepare,
  intelligenceInput,
} from "../../../shared/assessment/v1/ranges.mjs";
import {
  canonicalJSON,
  digest,
} from "../../../shared/assessment/v1/contracts.mjs";
const campaign = JSON.parse(
  readFileSync("qualification/bsg-07/iq06-executable/normalized-campaign.json"),
);
const selected = [
  ["QF-01", "10–25", "h1_10"],
  ["QF-02", "1–9", "h11_20"],
  ["QF-04", "10–25", "h21_30"],
  ["QF-06", "26–50", "h31_40"],
  ["QF-07", "51–100", "h1_10"],
  ["QF-08", "1–9", "none"],
  ["QF-09", "101+", "h11_20"],
  ["QF-10", "26–50", "h21_30"],
];
const scenarios = [];
for (const [source, size, hours] of selected) {
  const original = campaign.fixtures.find((x) => x.id === source);
  const answers = { ...original.answers, size, hours };
  const prepared = await prepare({
    contractVersion: version,
    assessmentVersion: "1",
    intent: "submit",
    idempotencyKey: "A".repeat(43),
    isSample: false,
    highHoursConfirmed: false,
    answers,
  });
  scenarios.push({
    id: "LAUNCH-014-" + source,
    source,
    expect: original.expect,
    answers: prepared.request.answers,
    snapshotDigest: prepared.snapshotDigest,
    inputDigest: await digest(canonicalJSON(intelligenceInput(prepared))),
  });
}
console.log(
  JSON.stringify(
    { contractVersion: version, proposalOnly: true, executions: 0, scenarios },
    null,
    2,
  ),
);
