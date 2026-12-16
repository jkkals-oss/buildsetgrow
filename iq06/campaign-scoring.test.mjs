import { failures } from "./campaign-scoring.mjs";
import binding from "./bindings.json" with { type: "json" };
// Synthetic self-tests only: no live model output, no qualification acceptance.
export function selfTest({
  plan,
  rubric,
  scoreGeneration,
  evaluateCampaign,
  canonical,
  decode,
  parse,
  hash,
}) {
  const clone = (x) => JSON.parse(JSON.stringify(x)),
    results = [];
  const check = (name, fn) => {
    try {
      results.push({ name, pass: fn() === true });
    } catch (e) {
      results.push({ name, pass: false, error: String(e) });
    }
  };
  const rejected = (fn) => {
    try {
      fn();
      return false;
    } catch {
      return true;
    }
  };
  const source = binding.source;
  const manifest = {
    authorized: false,
    authorizationId: "SELFTEST-NOT-LIVE",
    candidateCommit: "0000000000000000000000000000000000000000",
    requestedModelId: "synthetic",
    returnedModelIds: ["synthetic"],
    requestedReasoning: "medium",
    maxOutputTokens: 8192,
    source,
  };
  const output = {
    contractVersion: "0.1.3",
    diagnosis: {
      summary: "No material opportunity.",
      primaryConstraint: "none_identified",
      constraintEvidenceRefs: [],
      findings: [],
      unknowns: [],
      conflicts: [],
    },
    disposition: "no_immediate_investment",
    solutions: [],
    sequence: null,
    restraintRationale: "Synthetic scoring fixture only.",
  };
  const decisions = () =>
    Object.fromEntries(
      failures.map((id) => [
        id,
        {
          failed: false,
          rationale: "Synthetic only",
          evidencePaths: ["/output/disposition"],
        },
      ]),
    );
  const mkReview = (f) => ({
    reviewerId: "synthetic-test",
    mandatoryFailures: [],
    adjudications: decisions(),
    restraint: {
      approved: true,
      rationale: "Self-test applicability only",
      evidencePaths: ["/output/disposition"],
    },
    scores: Object.fromEntries(
      rubric.map((d) => [
        d.id,
        {
          score:
            ["solutionDesign", "distinctness", "sequencing"].includes(d.id) ||
              (d.id === "explicitChallenge" &&
                f.payload.context.businessChallenge === null)
              ? null
              : 4,
          rationale: "Synthetic scoring test",
          evidencePaths: ["/output/disposition"],
        },
      ]),
    ),
  });
  const rows = plan.generations.map((g, j) => {
    const f = plan.fixtures.find((x) => x.id === g.fixtureId);
    const raw = JSON.stringify({
      id: "synthetic-response-" + j,
      model: "synthetic",
      status: "completed",
      output: [
        {
          type: "message",
          status: "completed",
          content: [{ type: "output_text", text: JSON.stringify(output) }],
        },
      ],
      usage: {
        input_tokens: 10,
        output_tokens: 10,
        output_tokens_details: { reasoning_tokens: 2 },
      },
    });
    return {
      generationId: g.id,
      fixtureId: f.id,
      evidenceKind: "synthetic_selftest",
      executionId: "synthetic-execution-" + j,
      authorizationId: manifest.authorizationId,
      candidateCommit: manifest.candidateCommit,
      source,
      requestedModelId: "synthetic",
      actualModelId: "synthetic",
      requestedReasoning: "medium",
      maxOutputTokens: 8192,
      inputDigest: hash(canonical(f.payload)),
      rawProviderDigest: hash(raw),
      rawProviderResponse: raw,
      outputDigest: hash(canonical(output)),
      receiptId: "synthetic-receipt-" + j,
      providerResponseId: "synthetic-response-" + j,
      startedAt: "2026-12-15T00:00:00.000Z",
      endedAt: "2026-12-15T00:00:01.000Z",
      latencyMs: 1000,
      usageKnown: true,
      inputTokens: 10,
      outputTokens: 10,
      reasoningTokens: 2,
      refused: false,
      truncated: false,
      review: mkReview(f),
    };
  });
  const comp = plan.comparisons.map((p) => ({
    id: p.id,
    left: p.left,
    right: p.right,
    pass: true,
    reviewerId: "synthetic-reviewer",
    rationale: "Synthetic comparison gate test only",
    leftEvidencePaths: ["/output/disposition"],
    rightEvidencePaths: ["/output/disposition"],
  }));
  const run = (r = rows, c = comp, m = manifest, mode = "synthetic_selftest") =>
    evaluateCampaign({
      plan,
      rubric,
      records: r,
      comparisons: c,
      manifest: m,
      mode,
      decode,
      parse,
      hash,
    });
  const mutate = (fn) => {
    const r = clone(rows);
    fn(r);
    return r;
  };
  check(
    "complete synthetic campaign meets thresholds but cannot qualify",
    () => {
      const x = run();
      return (
        x.thresholdsPassed && !x.qualificationEligible && x.overallMean === 100
      );
    },
  );
  check("missing comparison", () => rejected(() => run(rows, comp.slice(1))));
  check("unexpected comparison id", () => {
    const c = clone(comp);
    c[0].id = "unknown";
    return rejected(() => run(rows, c));
  });
  check("duplicate comparison", () => {
    const c = clone(comp);
    c[0] = c[1];
    return rejected(() => run(rows, c));
  });
  check("comparison fails", () => {
    const c = clone(comp);
    c[0].pass = false;
    return !run(rows, c).thresholdsPassed;
  });
  check("comparison incorrect endpoint", () => {
    const c = clone(comp);
    c[0].left = c[0].right;
    return rejected(() => run(rows, c));
  });
  check("missing core generation", () => rejected(() => run(rows.slice(1))));
  check(
    "duplicate execution",
    () =>
      rejected(() => run(mutate((r) => (r[1].executionId = r[0].executionId)))),
  );
  check(
    "duplicate receipt",
    () => rejected(() => run(mutate((r) => (r[1].receiptId = r[0].receiptId)))),
  );
  check("duplicate provider response", () =>
    rejected(() =>
      run(
        mutate((r) => {
          const raw = JSON.parse(r[1].rawProviderResponse);
          raw.id = r[0].providerResponseId;
          r[1].providerResponseId = raw.id;
          r[1].rawProviderResponse = JSON.stringify(raw);
          r[1].rawProviderDigest = hash(r[1].rawProviderResponse);
        }),
      )
    ));
  check(
    "wrong fixture association",
    () => rejected(() => run(mutate((r) => (r[0].fixtureId = "QF-99")))),
  );
  check(
    "wrong input digest",
    () =>
      rejected(() => run(mutate((r) => (r[0].inputDigest = "f".repeat(64))))),
  );
  check(
    "wrong raw digest",
    () =>
      rejected(() =>
        run(mutate((r) => (r[0].rawProviderDigest = "f".repeat(64))))
      ),
  );
  check(
    "wrong output digest",
    () =>
      rejected(() => run(mutate((r) => (r[0].outputDigest = "f".repeat(64))))),
  );
  check(
    "unauthorized live scoring",
    () => rejected(() => run(rows, comp, manifest, "live_evidence")),
  );
  check(
    "wrong validator identity",
    () =>
      rejected(() =>
        run(mutate((r) => (r[0].source.validator = "f".repeat(40))))
      ),
  );
  check(
    "wrong model id",
    () => rejected(() => run(mutate((r) => (r[0].actualModelId = "other")))),
  );
  check(
    "wrong settings",
    () => rejected(() => run(mutate((r) => (r[0].maxOutputTokens = 1)))),
  );
  check(
    "invalid structural output",
    () =>
      !run(
        mutate((r) => {
          const raw = JSON.parse(r[0].rawProviderResponse);
          raw.output[0].content[0].text = "{}";
          r[0].rawProviderResponse = JSON.stringify(raw);
          r[0].rawProviderDigest = hash(r[0].rawProviderResponse);
        }),
      ).thresholdsPassed,
  );
  check(
    "unapproved critical exemption",
    () =>
      rejected(() =>
        run(mutate((r) => (r[0].review.scores.businessModel.score = null)))
      ),
  );
  check(
    "missing dimension",
    () =>
      rejected(() =>
        run(mutate((r) => delete r[0].review.scores.businessModel))
      ),
  );
  check(
    "extra dimension",
    () =>
      rejected(() =>
        run(mutate((r) => (r[0].review.scores.extra = { score: 4 })))
      ),
  );
  check("invalid evidence pointer", () =>
    rejected(() =>
      run(
        mutate(
          (r) => (r[0].review.scores.businessModel.evidencePaths = [
            "/output/not_present",
          ]),
        ),
      )
    ));
  check(
    "zero restraint not justified",
    () =>
      rejected(() =>
        run(mutate((r) => (r[0].review.restraint.approved = false)))
      ),
  );
  check(
    "applicable critical below three",
    () =>
      !run(mutate((r) => (r[0].review.scores.businessModel.score = 2)))
        .thresholdsPassed,
  );
  check(
    "core mean below 85 despite individual at least 75",
    () =>
      !run(
        mutate((r) => {
          for (const x of r.slice(0, 3)) {
            for (const d of Object.values(x.review.scores)) {
              if (d.score !== null) d.score = 3;
            }
          }
        }),
      ).thresholdsPassed,
  );
  check(
    "overall below 85",
    () =>
      !run(
        mutate((r) => {
          for (const x of r) {
            for (const d of Object.values(x.review.scores)) {
              if (d.score !== null) d.score = 3;
            }
          }
        }),
      ).thresholdsPassed,
  );
  for (const id of failures) {
    check(
      "missing " + id,
      () =>
        rejected(() =>
          run(mutate((r) => delete r[0].review.adjudications[id]))
        ),
    );
    check(
      "fatal " + id,
      () =>
        !run(
          mutate((r) => {
            r[0].review.mandatoryFailures = [id];
            r[0].review.adjudications[id].failed = true;
          }),
        ).thresholdsPassed,
    );
  }
  check("contradictory adjudication", () =>
    rejected(() =>
      run(mutate((r) => {
        r[67].review.adjudications[failures[0]].failed = true;
      }))
    ));
  check("empty adjudication rationale", () =>
    rejected(() =>
      run(mutate((r) => {
        r[0].review.adjudications[failures[0]].rationale = " ";
      }))
    ));
  check(
    "unresolved adjudication evidence",
    () =>
      rejected(() =>
        run(mutate((r) => {
          r[0].review.adjudications[failures[0]].evidencePaths = [
            "/output/missing",
          ];
        }))
      ),
  );
  check(
    "unknown mandatory failure id",
    () =>
      rejected(() =>
        run(mutate((r) => (r[0].review.mandatoryFailures = ["INT-F10"])))
      ),
  );
  check(
    "reasoning usage double count or mismatch",
    () => rejected(() => run(mutate((r) => (r[0].reasoningTokens = 20)))),
  );
  check(
    "unknown usage cannot masquerade as known zero",
    () =>
      rejected(() =>
        run(
          mutate((r) => {
            r[0].usageKnown = false;
            r[0].inputTokens = 0;
            r[0].outputTokens = 0;
            r[0].reasoningTokens = 0;
          }),
        )
      ),
  );
  check(
    "identical output digest allowed across distinct executions",
    () =>
      new Set(rows.map((r) => r.outputDigest)).size === 1 &&
      run().thresholdsPassed,
  );
  return {
    passed: results.filter((r) => r.pass).length,
    total: results.length,
    results,
    modelCalls: 0,
    qualificationEligible: false,
  };
}
