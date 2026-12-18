import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import manifest from "./integration.json" with { type: "json" };
import { newCapability, prepare as legacy } from "./contracts.mjs";
import { sample } from "./deterministic.mjs";
import {
  intelligenceInput,
  materiality,
  normalizeCommercial,
  prepare,
  revenueBands,
  trajectoryOptions,
} from "./rc3.mjs";
import { reportProjection } from "./report.mjs";

const raw = {
  contractVersion: "0.1.2",
  assessmentVersion: "1",
  intent: "submit",
  idempotencyKey: newCapability(),
  isSample: false,
  highHoursConfirmed: false,
  answers: sample,
};
const current = (answers) =>
  prepare({
    ...raw,
    contractVersion: "0.1.3",
    answers: { ...sample, ...answers },
  });

test("integration blobs match checkout", () => {
  for (const [path, id] of Object.entries(manifest.files)) {
    assert.equal(
      execFileSync("git", ["hash-object", path], { encoding: "utf8" }).trim(),
      id,
      path,
    );
  }
});

test("closed commercial fields and prohibited C0, DEL and C1", () => {
  for (const field of ["annualRevenueUsdBand", "revenueTrajectory12m"]) {
    for (
      const value of [
        null,
        1,
        false,
        {},
        [],
        "invalid",
        " ".repeat(16385),
        ...Array.from(
          { length: 65 },
          (_, i) => String.fromCharCode(i < 32 ? i : i + 95),
        ),
      ]
    ) {
      assert.throws(() => normalizeCommercial({ [field]: value }));
    }
    assert.deepEqual(normalizeCommercial({ [field]: "  " }), {});
  }
  assert.throws(() => normalizeCommercial({ unexpected: "" }));
});

test("legacy identity and all commercial combinations", async () => {
  const old = await legacy(raw), empty = await current({});
  assert.deepEqual(await prepare(raw), old);
  assert.deepEqual(await current({ annualRevenueUsdBand: " " }), empty);
  const fingerprints = new Set([old.requestFingerprint]),
    snapshots = new Set([old.snapshotDigest]);
  const states = {
    undefined: "omitted",
    not_sure: "unknown",
    prefer_not_to_disclose: "declined",
  };
  for (const [band, label] of [[], ...revenueBands]) {
    for (const [trajectory, tLabel] of [[], ...trajectoryOptions]) {
      const p = await current({
        annualRevenueUsdBand: band ? " " + band : "",
        revenueTrajectory12m: trajectory || "",
      });
      assert.deepEqual(p.results, old.results);
      fingerprints.add(p.requestFingerprint);
      snapshots.add(p.snapshotDigest);
      const { context: { commercialContext: c }, evidence } = intelligenceInput(
        p,
      );
      assert.equal(c.annualRevenueState, states[band] || "reported");
      assert.equal(c.revenueTrajectoryState, states[trajectory] || "reported");
      const value = (id) => evidence.find((e) => e.id === id)?.value;
      assert.equal(
        value("context.annual_revenue_usd_band"),
        states[band] ? undefined : label,
      );
      assert.equal(
        value("context.revenue_trajectory_12m"),
        states[trajectory] ? undefined : tLabel,
      );
      const status = states[band] || band === "under_500k"
        ? "unavailable"
        : trajectory === "pre_revenue_newly_established"
        ? "conditional"
        : "available";
      assert.equal(c.materiality.status, status);
      assert.equal(
        value("metric.labor_cost_revenue_ratio"),
        status === "available"
          ? JSON.stringify(c.materiality.bounds)
          : undefined,
      );
    }
  }
  assert.equal(fingerprints.size, 89);
  assert.equal(snapshots.size, 89);
});

test("independent denominator endpoints and zero", () => {
  const edges = [
    500000,
    1000000,
    5000000,
    10000000,
    25000000,
    50000000,
    100000000,
    Infinity,
  ];
  for (const cost of [0, 12345.67]) {
    for (
      const b of [undefined, "under_500k", "not_sure", "prefer_not_to_disclose"]
    ) assert.equal(materiality(cost, b), null);
    for (
      const [i, b] of [
        "500k_under_1m",
        "1m_under_5m",
        "5m_under_10m",
        "10m_under_25m",
        "25m_under_50m",
        "50m_under_100m",
        "100m_plus",
      ].entries()
    ) {
      assert.deepEqual(materiality(cost, b), {
        lowerRatio: cost / edges[i + 1],
        upperRatio: cost / edges[i],
        lowerInclusive: cost === 0,
        upperInclusive: true,
      });
    }
  }
});

for (const contractVersion of ["0.1.2", "0.1.3"]) {
  test("report authority " + contractVersion, async () => {
    const prepared = await prepare({ ...raw, contractVersion });
    const id = crypto.randomUUID();
    const intelligence = {
      contractVersion,
      diagnosis: {
        summary: "Wait.",
        primaryConstraint: "none_identified",
        constraintEvidenceRefs: [],
        findings: [],
        unknowns: [],
        conflicts: [],
      },
      disposition: "no_immediate_investment",
      solutions: [],
      sequence: null,
      restraintRationale: "No material opportunity.",
    };
    const response = {
      contractVersion,
      assessmentVersion: "1",
      requestId: id,
      snapshotId: id,
      snapshotDigest: prepared.snapshotDigest,
      results: prepared.results,
      persistenceStatus: "stored",
      generationStatus: "complete",
      intelligenceStatus: "complete",
      mode: "ai",
      failureCode: null,
      retryAfterSeconds: null,
      intelligence,
    };
    const project = (changes) =>
      reportProjection({
        prepared,
        response: { ...response, ...changes },
        validator: () => true,
      });
    if (contractVersion === "0.1.3") {
      for (const [field, value] of Object.entries({
        annualRevenueUsdBand: "1m_under_5m",
        revenueTrajectory12m: "declining",
        businessDescription: "A regional plumbing contractor.",
        businessChallenge: "Improve scheduling.",
      })) {
        const changed = await current({ [field]: value });
        assert.notEqual(changed.snapshotDigest, prepared.snapshotDigest);
        assert.deepEqual(changed.results, prepared.results);
        assert.throws(() => reportProjection({
          prepared: { ...prepared, request: changed.request }, response,
        }), { code: "INVALID_RESPONSE" }, field);
      }
    }
    const forged = "a".repeat(64);
    assert.throws(() => reportProjection({
      prepared: { ...prepared, snapshotDigest: forged },
      response: { ...response, snapshotDigest: forged },
      validator: () => true,
    }));
    assert.equal(project({}).state, "personalized");
    assert.deepEqual(project({}).recommendations, []);
    assert.equal(
      project({}).restraintRationale,
      intelligence.restraintRationale,
    );
    for (
      const x of [
        id,
        prepared.snapshotDigest,
        raw.idempotencyKey,
        "constraintEvidenceRefs",
      ]
    ) {
      assert(!JSON.stringify(project({})).includes(x));
    }
    for (
      const [args, state] of [[{}, "diagnostic"], [
        { fictional: true },
        "sample",
      ], [{ unavailable: true }, "unavailable"]]
    ) assert.equal(reportProjection({ prepared, ...args }).state, state);
    for (
      const changes of [
        { snapshotDigest: "0".repeat(64) },
        { contractVersion: "wrong" },
        { intelligence: {} },
        { intelligence: { ...intelligence, contractVersion: "wrong" } },
        {
          intelligence: {
            ...intelligence,
            diagnosis: {
              ...intelligence.diagnosis,
              primaryConstraint: "decision",
              constraintEvidenceRefs: ["context.annual_revenue_usd_band"],
            },
          },
        },
      ]
    ) assert.throws(() => project(changes));
  });
}
