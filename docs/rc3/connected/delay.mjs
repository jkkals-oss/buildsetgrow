// Isolated staging only. Delay is fixed by the operator, never by a request.
// The zero-investment structure mirrors supabase/tests/current.cjs.
export function delayedMock(ms) {
  if (![80000, 119000, 121000].includes(ms)) throw Error("Unsupported delay");
  return async (_, signal) => {
    await new Promise((resolve, reject) => {
      signal.throwIfAborted();
      const timer = setTimeout(resolve, ms);
      signal.addEventListener(
        "abort",
        () => {
          clearTimeout(timer);
          reject(new Error("deadline"));
        },
        { once: true },
      );
    });
    const text = JSON.stringify({
      contractVersion: "0.1.3",
      diagnosis: {
        summary: "Synthetic timing check only.",
        primaryConstraint: "none_identified",
        constraintEvidenceRefs: [],
        findings: [],
        unknowns: [],
        conflicts: [],
      },
      disposition: "no_immediate_investment",
      solutions: [],
      sequence: null,
      restraintRationale: "No investment indicated by this test.",
    });
    return Response.json({
      model: "mock",
      status: "completed",
      output: [
        {
          type: "message",
          status: "completed",
          content: [{ type: "output_text", text }],
        },
      ],
    });
  };
}
