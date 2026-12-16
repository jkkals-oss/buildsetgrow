import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveTransport } from "../../src/68tJ3eibMp2PzUkKstSa7g.frame/components/assessmentTransport.mjs";
import {
  createCoordinator,
  createTransport,
} from "../../src/68tJ3eibMp2PzUkKstSa7g.frame/components/assessmentLifecycle.mjs";
import { service } from "../../supabase/functions/generate-assessment-recommendations/service.mjs";
import { sample } from "../../shared/assessment/v1/deterministic.mjs";
import { newCapability } from "../../shared/assessment/v1/contracts.mjs";
import { decodeProvider } from "../../shared/intelligence/v0.1.2/validate.mjs";
import schema from "../../shared/intelligence/v0.1.2/output.schema.json" with {
  type: "json",
};

const origin = "https://buildsetgrow.com";
const endpoint =
  "https://abcdefghijklmnopqrst.supabase.co/functions/v1/generate-assessment-recommendations";
const config = { mode: "production", origin, endpoint };
test("default denial, independent pin, origin and mode isolation", () => {
  assert.equal(resolveTransport(config), undefined);
  assert.equal(resolveTransport(config, [endpoint]).url, endpoint);
  for (
    const change of [
      { mode: undefined },
      { mode: "local" },
      { disabled: "true" },
      { disabled: "" },
      { origin: "http://buildsetgrow.com" },
      { origin: "http://localhost" },
      { mode: "fixture" },
    ]
  ) {
    assert.equal(
      resolveTransport({ ...config, ...change }, [endpoint]),
      undefined,
    );
  }
  for (
    const url of [
      "",
      endpoint + "?",
      endpoint + "#",
      endpoint + "/",
      endpoint.replace("https", "http"),
      endpoint.replace("//", "//user@"),
      endpoint.replace(".co/", ".co:443/"),
      endpoint.replace(".co/", ".co.invalid/"),
      endpoint.replace("/v1/", "/v1/../v1/"),
      "https://127.0.0.1",
    ]
  ) {
    assert.equal(
      resolveTransport({ ...config, endpoint: url }, [url]),
      undefined,
    );
  }
  const fixture = { mode: "fixture", origin: "http://localhost:4174" };
  assert.equal(resolveTransport(fixture).url, "/__fixtures/assessment");
  assert.equal(resolveTransport({ ...fixture, endpoint }), undefined);
  assert.equal(resolveTransport({ ...fixture, origin }), undefined);
});
const input = {
  contractVersion: "0.1.2",
  assessmentVersion: "1",
  isSample: false,
  intent: "submit",
  highHoursConfirmed: false,
  idempotencyKey: newCapability(),
  answers: sample,
};
const pad = (s, n) => s + " ".repeat(n - new TextEncoder().encode(s).length);
test("stream boundaries, no side effects on denial and sanitized errors", async () => {
  let calls = 0;
  const rpc = () => {
    calls++;
    throw Error("SECRET_SENTINEL");
  };
  const send = (body, length, ingress = true) =>
    service({ rpc, provider: rpc, origins: [origin], ingress })(
      new Request("https://example.invalid", {
        method: "POST",
        headers: {
          origin,
          "content-type": "application/json",
          ...(length ? { "content-length": length } : {}),
        },
        body: new Blob([body.slice(0, 2), body.slice(2)]).stream(),
        duplex: "half",
      }),
    );
  const full = pad(JSON.stringify(input), 16384);
  assert.equal((await send(full, null, false)).status, 503);
  for (const length of [null, "2"]) {
    assert.equal((await send(full + " ", length)).status, 413);
  }
  for (
    const change of [
      { contractVersion: "1" },
      { assessmentVersion: "2" },
      { extra: true },
      { idempotencyKey: "invalid" },
      { answers: { ...sample, hours: "1e3" } },
      { answers: { ...sample, businessChallenge: "x".repeat(501) } },
      { answers: { ...sample, industry: "invalid" } },
      { answers: { ...sample, rate: undefined } },
    ]
  ) {
    const r = await send(JSON.stringify({ ...input, ...change }));
    assert.ok([400, 422].includes(r.status));
    assert.equal(r.headers.get("cache-control"), "no-store");
    assert.ok(!(await r.text()).includes(input.idempotencyKey));
  }
  assert.equal((await send("[".repeat(25) + "0" + "]".repeat(25))).status, 400);
  assert.equal(calls, 0);
  const result = await send(full);
  assert.equal(calls, 1);
  assert.equal(result.status, 503);
  assert.doesNotMatch(await result.text(), /SECRET_SENTINEL|idempotencyKey/);
});
test("fetch protections, sample denial and 96 KiB cap", async () => {
  let calls = 0;
  const send = createTransport("/__fixtures/assessment", async (_, options) => {
    calls++;
    assert.equal(options.redirect, "error");
    assert.equal(options.credentials, "omit");
    assert.equal(options.cache, "no-store");
    assert.equal(options.referrerPolicy, "no-referrer");
    return new Response(pad("{}", 98303 + calls));
  });
  await assert.rejects(send({ ...input, isSample: true }));
  assert.deepEqual(Object.keys((await send(input)).body), []);
  await assert.rejects(send(input), /too large/);
  assert.equal(calls, 2);
});
test("provider byte boundaries", () => {
  const zero = {
    contractVersion: "0.1.2",
    diagnosis: {
      summary: "Low pressure",
      primaryConstraint: "none_identified",
      constraintEvidenceRefs: [],
      findings: [],
      unknowns: [],
      conflicts: [],
    },
    disposition: "no_immediate_investment",
    solutions: [],
    sequence: null,
    restraintRationale: "Defer investment.",
  };
  const raw = (n) =>
    JSON.stringify({
      status: "completed",
      output: [{
        type: "message",
        status: "completed",
        content: [{ type: "output_text", text: pad(JSON.stringify(zero), n) }],
      }],
    });
  const exact = pad(raw(65536), 262144);
  assert.deepEqual(
    JSON.parse(JSON.stringify(decodeProvider(exact, schema, []))),
    zero,
  );
  for (const bad of [exact + " ", raw(65537)]) {
    assert.throws(() => decodeProvider(bad, schema, []));
  }
});
test("preflight, cooldown visibility and ingress denial without Origin", async () => {
  const handle = service({
    origins: [origin],
    rpc: async () => ({ error: "RATE_LIMITED" }),
  });
  const url = "https://example.invalid";
  const preflight = await handle(
    new Request(url, { method: "OPTIONS", headers: { origin } }),
  );
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("Access-Control-Allow-Origin"), origin);
  assert.equal(preflight.headers.get("Access-Control-Allow-Credentials"), null);
  const post = {
    method: "POST",
    body: JSON.stringify(input),
    headers: { "content-type": "application/json" },
  };
  const limited = await handle(
    new Request(url, { ...post, headers: { ...post.headers, origin } }),
  );
  assert.equal(limited.status, 429);
  assert.equal(
    limited.headers.get("Access-Control-Expose-Headers"),
    "Retry-After",
  );
  assert.equal(
    (await limited.json()).error.retryAfterSeconds,
    Number(limited.headers.get("Retry-After")),
  );
  let persistenceCalls = 0, providerCalls = 0, bodyReads = 0;
  const closed = service({
    ingress: false, origins: [origin],
    rpc: () => { persistenceCalls++; throw Error("RPC forbidden"); },
    provider: () => { providerCalls++; throw Error("Provider forbidden"); },
  });
  for (const method of ["POST", "GET", "OPTIONS"]) {
    for (const requestOrigin of [null, origin, "https://invalid.example"]) {
      // Poisoned body getter proves denial before parsing, not just malformed input rejection.
      const req = {
        method,
        headers: new Headers({
          "content-type": "application/json",
          ...(requestOrigin ? { origin: requestOrigin } : {}),
        }),
        get body() { bodyReads++; throw Error("Body access forbidden"); },
      };
      const denied = await closed(req);
      assert.equal(denied.status, 503);
      assert.equal(denied.headers.get("cache-control"), "no-store");
      assert.deepEqual(await denied.json(), {
        contractVersion: "0.1.2", error: { code: "SERVICE_UNAVAILABLE" },
      });
    }
  }
  assert.deepEqual([bodyReads, persistenceCalls, providerCalls], [0, 0, 0]);
});
test("interrupted provider stream gives one terminal failure without leaking detail", async () => {
  let attempts = 0, finish;
  const id = crypto.randomUUID();
  let row;
  const handle = service({
    origins: [origin],
    prompt:  (await import("node:fs")).readFileSync("shared/intelligence/v0.1.2/prompt.md","utf8"),
    rpc: async (p) => {
      if (p.op === "finish") {
        finish = p;
        return { ...row, status: "failed", failure: p.failure };
      }
      row = {
        id,
        snapshot: p.snapshot,
        results: p.results,
        status: "generating",
        failure: null,
        output: null,
      };
      return {
        ...row,
        claim: {
          attempt: crypto.randomUUID(),
          model: "fixture",
          timeout: 100,
          tokens: 8192,
          effort: "medium",
        },
      };
    },
    provider: async () => {
      attempts++;
      return new Response(
        new ReadableStream({
          start(c) {
            c.enqueue(new Uint8Array([123]));
          },
          pull(c) {
            c.error(Error("SECRET_SENTINEL"));
          },
        }),
      );
    },
  });
  const r = await handle(
    new Request("https://example.invalid", {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
  assert.equal(attempts, 1);
  assert.ok(finish.failure);
  const body = await r.json();
  assert.equal(body.mode, "deterministic");
  assert.equal(body.intelligence, null);
  assert.doesNotMatch(JSON.stringify(body), /SECRET_SENTINEL|idempotencyKey/);
});
test("display expiry aborts, manual recovery keeps capability and rejects stale UUID", async () => {
  const calls = [], states = [], timers = new Map();
  let finish;
  const c = createCoordinator({
    notify: (v) => states.push(v),
    schedule: (fn, ms) => {
      timers.set(ms, fn);
      return ms;
    },
    cancel: (id) => timers.delete(id),
    transport: (request, signal) =>
      new Promise((resolve) => {
        calls.push({ request, signal });
        finish = resolve;
      }),
  });
  const wait = async (n) => {
    for (let i = 0; i < 100 && calls.length < n; i++) {
      await new Promise((r) => setTimeout(r, 5));
    }
    assert.equal(calls.length, n);
  };
  c.submit(sample, false, false);
  c.submit(sample, false, false);
  await wait(1);
  timers.get(30000)();
  assert.ok(calls[0].signal.aborted && states.at(-1).recoverable);
  assert.equal(timers.size, 0);
  c.recover();
  await wait(2);
  assert.deepEqual(calls[1].request, {
    ...calls[0].request,
    intent: "recover",
  });
  const { prepare } = await import("../../shared/assessment/v1/rc3.mjs");
  const { results, snapshotDigest } = await prepare(calls[0].request);
  const pending = (id) => ({
    status: 202,
    body: {
      contractVersion: calls[0].request.contractVersion,
      assessmentVersion: "1",
      requestId: id,
      snapshotId: id,
      snapshotDigest,
      persistenceStatus: "stored",
      generationStatus: "generating",
      intelligenceStatus: "generating",
      results,
      intelligence: null,
      mode: "deterministic",
      failureCode: null,
      retryAfterSeconds: 2,
    },
  });
  const original = crypto.randomUUID();
  finish(pending(original));
  await new Promise(setImmediate);
  timers.get(2000)();
  await wait(3);
  finish(pending(crypto.randomUUID()));
  await new Promise(setImmediate);
  assert.equal(states.at(-1).intelligence, "rejected");
  assert.equal(states.at(-1).requestId, original);
  assert.equal(states.at(-1).persistence, "stored");
  c.reset();
});
