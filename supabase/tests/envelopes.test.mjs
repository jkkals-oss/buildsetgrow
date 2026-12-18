import test from "node:test";
import assert from "node:assert/strict";
import { service } from "../functions/generate-assessment-recommendations/service.mjs";
import { sample } from "../../shared/assessment/v1/deterministic.mjs";

const valid = {
  contractVersion: "0.1.3", assessmentVersion: "1", intent: "submit",
  isSample: false, highHoursConfirmed: false, idempotencyKey: "A".repeat(43),
  answers: sample,
};
function reject(name, input, status, code, expected, ingress = true) {
  test(name, async () => {
    let touched = false;
    const handle = service({ ingress, rpc: () => { touched = true; } });
    const req = new Request("https://example.invalid", {
      method: "POST", headers: { "content-type": "application/json" },
      body: typeof input === "string" ? input : JSON.stringify(input),
    });
    const res = await handle(req);
    assert.equal(touched, false);
    if (!ingress) assert.equal(req.bodyUsed, false);
    assert.equal(res.status, status);
    assert.deepEqual(await res.json(), { contractVersion: expected, error: { code } });
  });
}
for (const field of ["annualRevenueUsdBand", "revenueTrajectory12m"]) {
  reject(field, { ...valid, answers: { ...sample, [field]: "invalid" } },
    422, "INVALID_ANSWERS", "0.1.3");
}
for (const contractVersion of ["0.1.2", "0.1.3"]) {
  const input = { ...valid, contractVersion };
  reject(contractVersion + " missing required answer", {
    ...input, answers: { ...sample, hours: undefined },
  }, 422, "INVALID_ANSWERS", contractVersion);
  reject(contractVersion + " high hours", {
    ...input, answers: { ...sample, hours: "80" },
  }, 422, "HIGH_HOURS_CONFIRMATION_REQUIRED", contractVersion);
  reject(contractVersion + " incomplete request", {
    ...input, idempotencyKey: undefined,
  }, 400, "INVALID_REQUEST", contractVersion);
}
reject("unsupported", { ...valid, contractVersion: "untrusted" }, 422, "UNSUPPORTED_VERSION", "0.1.2");
reject("malformed", '{"contractVersion":"0.1.3",', 400, "INVALID_REQUEST", "0.1.2");
reject("closed ingress", valid, 503, "SERVICE_UNAVAILABLE", "0.1.2", false);
