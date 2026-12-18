import { test } from "node:test";
import assert from "node:assert/strict";
import { sample } from "../../shared/assessment/v1/deterministic.mjs";
import { newCapability } from "../../shared/assessment/v1/contracts.mjs";
import { service } from "../functions/generate-assessment-recommendations/service.mjs";
import { readFileSync } from "node:fs";
const prompt = readFileSync(
  new URL("../../shared/intelligence/v0.1.3/prompt.md", import.meta.url),
  "utf8",
);
const origin = "https://buildsetgrow.com";
const input = {
  answers: {...sample,annualRevenueUsdBand:"1m_under_5m"},
  intent: "submit",
  idempotencyKey: newCapability(),
  assessmentVersion: "1",
  contractVersion: "0.1.3",
  highHoursConfirmed: false,
  isSample: false,
};
const zero = {
  contractVersion: "0.1.3",
  diagnosis: {
    summary: "No immediate investment.",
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
const envelope = {
  model: "mock-snapshot",
  usage: {
    input_tokens: 100,
    output_tokens: 50,
    output_tokens_details: { reasoning_tokens: 10 },
  },
  status: "completed",
  output: [{
    type: "message",
    status: "completed",
    content: [{ type: "output_text", text: JSON.stringify(zero) }],
  }],
};
function request(body = JSON.stringify(input), options = {}) {
  return new Request("https://example.invalid", {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body,
    ...options,
  });
}
function fixture(provider, failWrite = false) {
  const calls = [];
  let saved;
  async function rpc(p) {
    calls.push(p);
    if (p.op === "finish") {
      if (failWrite) throw Error("private");
      saved = {
        ...saved,
        status: p.failure ? "failed" : "complete",
        output: p.output ?? null,
        failure: p.failure ?? null,
      };
      return saved;
    }
    if (saved) return saved;
    saved = {
      id: crypto.randomUUID(),
      snapshot: p.snapshot,
      results: p.results,
      status: "generating",
      failure: null,
      output: null,
    };
    return {
      ...saved,
      claim: {
        attempt: crypto.randomUUID(),
        model: "fixture",
        timeout: 100,
        tokens: 8192,
        effort: "medium",
      },
    };
  }
  return {
    calls,
    handle: service({
      provider,
      rpc,
      prompt013: prompt,
      origins: [origin],
      secret: "fixture",
    }),
  };
}
test("closed transport and strict input before RPC", async () => {
  const { handle, calls } = fixture();
  for (
    const [req, status] of [
      [request(null, { method: "GET" }), 405],
      [request(null, { method: "OPTIONS" }), 204],
      [
        request("{}", {
          headers: { origin: "https://buildsetgrow.com.invalid" },
        }),
        403,
      ],
      [request("{}", { headers: { "content-type": "text/plain" } }), 415],
      [request(" ".repeat(16385)), 413],
      [request(new Uint8Array([255])), 400],
      [request('{"a":1,"\\u0061":2}'), 400],
      [request(JSON.stringify({ ...input, isSample: true })), 422],
      [
        request(
          JSON.stringify({ ...input, answers: { ...sample, hours: "41" } }),
        ),
        422,
      ],
    ]
  ) {
    const response = await handle(req);
    assert.equal(response.status, status);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
  }
  assert.equal(calls.length, 0);
});
test("minimized strict Responses request, successful restraint, usage and replay", async () => {
  let sent, count = 0;
  const { handle, calls } = fixture((body) => {
    sent = body;
    count++;
    return Response.json(envelope, { headers: { "x-request-id": "req_123" } });
  });
  const response = await handle(request(), "verified-client");
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body.intelligence, zero);
  assert.equal(body.mode, "ai");
  assert.equal(sent.instructions, prompt);
  assert.equal(sent.text.format.strict, true);
  assert.equal(sent.text.format.name, "bsg03_v013");
  assert.equal(sent.max_output_tokens, 8192);
  assert.equal(JSON.parse(sent.input).labeledAnswers.length, 10);
  assert.doesNotMatch(
    sent.input,
    /"(salary|rate|weeks|people|hours|annualLaborCostUsd|snapshotDigest|idempotencyKey)"/,
  );
  assert(!JSON.stringify(calls).includes(input.idempotencyKey));
  assert.match(calls[0].client, /^[a-f0-9]{64}$/);
  assert.deepEqual(calls[1].usage, { input: 100, output: 50, reasoning: 10 });
  assert.equal(calls[1].returnedModel, "mock-snapshot");
  assert.equal(calls[1].providerId, "req_123");
  assert.deepEqual(
    await (await handle(
      request(JSON.stringify({ ...input, intent: "recover" })),
    )).json(),
    body,
  );
  assert.equal(count, 1);
});
for (
  const [name, provider, code] of [
    [
      "malformed UTF-8",
      () => new Response(new Uint8Array([255])),
      "INVALID_OUTPUT",
    ],
    ["oversize", () => new Response(" ".repeat(262145)), "INVALID_OUTPUT"],
    [
      "duplicate key",
      () => new Response('{"status":"completed","status":"completed"}'),
      "INVALID_OUTPUT",
    ],
    [
      "truncated",
      () => Response.json({ ...envelope, status: "incomplete" }),
      "PROVIDER_ERROR",
    ],
    ["refused", () =>
      Response.json({
        ...envelope,
        output: [{
          type: "message",
          status: "completed",
          content: [{ type: "refusal" }],
        }],
      }), "INVALID_OUTPUT"],
    ["invalid evidence", () =>
      Response.json({
        ...envelope,
        output: [{
          type: "message",
          status: "completed",
          content: [{
            type: "output_text",
            text: JSON.stringify({
              ...zero,
              diagnosis: {
                ...zero.diagnosis,
                constraintEvidenceRefs: ["fake"],
              },
            }),
          }],
        }],
      }), "INVALID_OUTPUT"],
    [
      "HTTP error",
      () => new Response("private", { status: 500 }),
      "PROVIDER_ERROR",
    ],
    ["timeout", () => new Response(new ReadableStream({})), "PROVIDER_TIMEOUT"],
  ]
) {
  test(name + " gives deterministic terminal fallback", async () => {
    const { handle, calls } = fixture(provider);
    const body = await (await handle(request())).json();
    assert.equal(body.failureCode, code);
    assert.equal(body.mode, "deterministic");
    assert.equal(body.intelligence, null);
    assert.equal(body.results.annualHours, 1920);
    assert.equal(calls.length, 2);
  });
}
test("uncertain commit yields only generic 503", async () => {
  const { handle, calls } = fixture(() => Response.json(envelope), true);
  const res = await handle(request());
  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), {
    contractVersion: "0.1.3",
    error: { code: "SERVICE_UNAVAILABLE" },
  });
  assert.equal(calls.length, 2);
});

for (const stalled of ["stream", "submit", "provider", "finish", "none"]) {
  test("shared request clock across stages: " + stalled, async () => {
    const stages = [];
    const wait = async (stage) => {
      stages.push(stage);
      if (stage === stalled) await new Promise(() => {});
      await new Promise((resolve) => setTimeout(resolve, 30));
    };
    const rpc = async (p, signal) => {
      await wait(p.op);
      signal.throwIfAborted();
      return {
        id: p.id ?? crypto.randomUUID(),
        snapshot: p.snapshot,
        results: p.results,
        status: "generating",
        failure: null,
        output: null,
        claim: { timeout: 1000, attempt: crypto.randomUUID(), tokens: 8192 },
      };
    };
    const handler = service({
      origins: [origin],
      overallMs: 110,
      rpc,
      prompt013: prompt,
      provider: async () => {
        await wait("provider");
        return Response.json(envelope);
      },
    });
    const body = new ReadableStream({
      async pull(c) {
        await wait("stream");
        c.enqueue(new TextEncoder().encode(JSON.stringify(input)));
        c.close();
      },
    });
    const started = performance.now();
    const result = await handler(request(body, { duplex: "half" }));
    const elapsed = performance.now() - started;
    console.log(stages.join(" -> "), Math.round(elapsed), "ms");
    assert(elapsed >= 100 && elapsed < 260);
    assert.equal(result.status, 503);
    assert.deepEqual(await result.json(), {
      contractVersion: stalled==="stream"?"0.1.2":"0.1.3",
      error: { code: "SERVICE_UNAVAILABLE" },
    });
    assert.deepEqual(
      stages,
      ["stream", "submit", "provider", "finish"].slice(
        0,
        stalled === "none"
          ? 4
          : ["stream", "submit", "provider", "finish"].indexOf(stalled) + 1,
      ),
    );
  });
}
