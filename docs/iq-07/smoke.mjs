// No network client, credentials or target included. Caller supplies an approved adapter.
import {
  newCapability,
  parseStrictJSON,
  prepare,
  validateResponse,
} from "../../shared/assessment/v1/contracts.mjs";
export async function smoke(send, origin) {
  const expect = (pass, step) => {
    if (!pass) throw Error("Smoke failed at " + step);
  };
  const base = {
    contractVersion: "0.1.2",
    assessmentVersion: "1",
    intent: "submit",
    isSample: false,
    highHoursConfirmed: false,
    idempotencyKey: newCapability(),
    answers: {
      industry: "Construction & trades",
      industryOther: "",
      size: "10–25",
      priority: "Both",
      businessDescription: "",
      businessChallenge: "",
      basis: "hourly",
      people: "3",
      hours: "4",
      weeks: "45",
      rate: "25",
      salary: "",
      owner: "1",
      decisions: "2",
      systems: "1",
      visibility: "2",
      growth: "1",
      process: "2",
      product: "3",
      customerData: "3",
      customerExperience: "3",
      revenueChannels: "3",
      growthBarrier: "5",
    },
  };
  const prepared = await prepare(base);
  const request = async (method, status, body, from = origin) => {
    const response = await send({
      method,
      headers: {
        Origin: from,
        "Content-Type": "application/json",
        ...(method === "OPTIONS"
          ? {
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
          }
          : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: "error",
      credentials: "omit",
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
    });
    expect(response.status === status, method + " status " + status);
    expect(response.headers.get("cache-control") === "no-store", "cache");
    expect(
      response.headers.get("access-control-allow-origin") ===
        (from === origin ? origin : null),
      "origin",
    );
    if (status === 204) return;
    const bytes = await response.bytes();
    expect(bytes.length <= 98304, "envelope size");
    return parseStrictJSON(
      new TextDecoder("utf-8", { fatal: true }).decode(bytes),
    );
  };
  const error = (body, code) =>
    expect(
      body.contractVersion === "0.1.2" && Object.keys(body).length === 2 &&
        body.error.code === code && Object.keys(body.error).length === 1,
      code,
    );
  await request("OPTIONS", 204);
  error(
    await request("OPTIONS", 403, undefined, "https://unapproved.invalid"),
    "ORIGIN_NOT_ALLOWED",
  );
  error(await request("GET", 405), "METHOD_NOT_ALLOWED");
  error(await request("POST", 400, {}), "INVALID_REQUEST");
  error(
    await request("POST", 404, { ...base, intent: "recover" }),
    "RECOVERY_UNAVAILABLE",
  );
  let id;
  for (const intent of ["submit", "recover", "submit"]) {
    const result = await request("POST", 200, { ...base, intent });
    validateResponse(
      result,
      prepared.results,
      prepared.snapshotDigest,
      () => false,
    );
    expect(
      result.failureCode === "AI_DISABLED" && result.mode === "deterministic" &&
        result.intelligence === null,
      "disabled",
    );
    id ??= result.snapshotId;
    expect(result.snapshotId === id, "stable replay");
  }
  const changed = {
    ...base,
    answers: { ...base.answers, businessChallenge: "Synthetic change" },
  };
  error(await request("POST", 409, changed), "IDEMPOTENCY_CONFLICT");
  error(
    await request("POST", 404, { ...changed, intent: "recover" }),
    "RECOVERY_UNAVAILABLE",
  );
  return id; // Only for scoped operator cleanup in the same protected session. Never log.
}
