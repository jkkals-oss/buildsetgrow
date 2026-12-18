import "./provenance.mjs";
import { validatedResponse } from "../shared/assessment/v1/authority.mjs";
import { preparation } from "./preparation.mjs";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const binding = JSON.parse(
  fs.readFileSync(path.join(here, "bindings.json"), "utf8"),
);
const intel = "shared/intelligence/v0.1.3/",
  evalPath = "qualification/bsg-05/continuation/evaluation/";
const assert = (p, msg) => {
  if (!p) throw Error(msg);
};
const hash = (x) => createHash("sha256").update(x).digest("hex");
const blob = (x) =>
  createHash("sha1").update(`blob ${x.length}\0`).update(x).digest("hex");
const stable = (x) =>
  Array.isArray(x)
    ? x.map(stable)
    : x && typeof x === "object"
      ? Object.fromEntries(
          Object.keys(x)
            .sort()
            .map((k) => [k, stable(x[k])]),
        )
      : x;
const canonical = (x) => JSON.stringify(stable(x));
const json = (x) => JSON.stringify(x, null, 2) + "\n";
const own = (o, k) => Object.hasOwn(o, k);
const nonblank = (s) => typeof s === "string" && s.trim().length > 0;
const count = (n) => Number.isInteger(n) && n >= 0 && n <= 2147483647;
const safeId = (s) =>
  typeof s === "string" && /^[\w.:-]{1,160}$/.test(s) ? s : null;
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const args = process.argv.slice(2),
  mode = args[0] ?? "--help";
const opt = (k) => {
  const i = args.indexOf(k);
  return i < 0 ? null : args[i + 1];
};
const key = () => {
  assert(globalThis.iqBridge === true, "broker required");
  const v = process.env.OPENAI_API_KEY;
  assert(
    v === "iq06-placeholder-no-authority",
    "runner accepts broker placeholder only",
  );
  return v;
};
// Do not print raw exception/provider content; evidence is written to private files only.
function privateWrite(file, text, exclusive = true) {
  if (process.env.OPENAI_API_KEY && text.includes(process.env.OPENAI_API_KEY)) {
    throw Error("credential-like content rejected");
  }
  const fd = fs.openSync(file, exclusive ? "wx" : "w", 0o600);
  try {
    fs.writeFileSync(fd, text);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  const dir = fs.openSync(path.dirname(file), "r");
  try {
    fs.fsyncSync(dir);
  } finally {
    fs.closeSync(dir);
  }
}
function privateAppend(file, text) {
  if (process.env.OPENAI_API_KEY && text.includes(process.env.OPENAI_API_KEY)) {
    throw Error("credential-like content rejected");
  }
  const fd = fs.openSync(file, "a", 0o600);
  try {
    fs.writeFileSync(fd, text);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
}
function atomicWrite(file, text) {
  const tmp = file + "." + randomUUID() + ".tmp";
  privateWrite(tmp, text);
  fs.renameSync(tmp, file);
  const fd = fs.openSync(path.dirname(file), "r");
  try {
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
}
import * as current from "../shared/assessment/v1/rc3.mjs";
import { calculate } from "../shared/assessment/v1/deterministic.mjs";
import * as contracts from "../shared/assessment/v1/contracts.mjs";
import * as v from "../shared/intelligence/v0.1.3/validate.mjs";
import { build } from "../qualification/bsg-07/iq06-executable/normalize.mjs";
import { build as construct } from "../qualification/bsg-07/commercial-revision/build.mjs";
import { commercialTests } from "../qualification/bsg-07/iq06-executable/commercial-tests.mjs";
async function load(repo) {
  assert(
    fs.realpathSync(repo) === fs.realpathSync(path.join(here, "..")),
    "source root",
  );
  const read = (p) => fs.readFileSync(path.join(repo, p));
  const data = (p) => JSON.parse(read(p));
  const base = "qualification/bsg-07/",
    dir = base + "iq06-executable/",
    rev = base + "commercial-revision/";
  const original = data(evalPath + "independent-campaign.json");
  const spec = data(rev + "revision.json");
  const side = construct(original, spec);
  assert(
    canonical(side) === canonical(data(rev + "campaign-sidecar.json")),
    "construction",
  );
  const plan = build(
    data(rev + "campaign-sidecar.json"),
    current,
    calculate,
    contracts.canonicalJSON,
  );
  assert(
    JSON.stringify(plan) + "\n" ===
      read(dir + "normalized-campaign.json").toString(),
    "campaign bytes",
  );
  const schema = data(intel + "output.schema.json"),
    prompt = read(intel + "prompt.md").toString();
  const preparedBy = new Map(),
    fBy = new Map(),
    payloads = [];
  for (const f of plan.fixtures) {
    const p = await current.prepare({
      contractVersion: current.version,
      assessmentVersion: "1",
      intent: "submit",
      idempotencyKey: "A".repeat(43),
      isSample: false,
      highHoursConfirmed: f.highHoursConfirmed,
      answers: f.answers,
    });
    assert(
      canonical(current.intelligenceInput(p)) === canonical(f.payload),
      "payload",
    );
    preparedBy.set(f.id, p);
    fBy.set(f.id, f);
    payloads.push({
      fixtureId: f.id,
      currentInputDigest: hash(canonical(f.payload)),
    });
  }
  const cfg = readJson(path.join(here, "config.proposed.json"));
  const first = JSON.stringify(
    requestBody(fBy.get("QF-01"), cfg, { prompt, schema }),
  );
  assert(
    first === read(dir + "first-request.json").toString() &&
      hash(first) === readJson(path.join(here, "approval.json")).request_sha256,
    "request bytes",
  );
  const tests = JSON.parse(
    execFileSync(process.execPath, [path.join(repo, intel + "tests.mjs")]),
  );
  const extra = commercialTests(
    schema,
    v.validate,
    v.decodeProvider,
    data("shared/intelligence/v0.1.2/output.schema.json"),
  );
  assert(
    tests.passed === 51 &&
      tests.total === 51 &&
      extra.length === 16 &&
      extra.every((t) => t.pass),
    "mechanical",
  );
  return {
    plan,
    prompt,
    schema,
    preparedBy,
    fBy,
    payloads,
    v,
    contracts,
    differences: [],
    groups: {
      preparation: preparation(original, spec, side, plan),
      tests: tests.results.concat(extra),
      comparisons: plan.normalizedChecks,
    },
  };
}
function requestBody(f, c, s) {
  return {
    model: c.requestedModelId,
    instructions: s.prompt,
    input: JSON.stringify(f.payload),
    store: false,
    reasoning: { effort: c.reasoningEffort },
    max_output_tokens: c.maxOutputTokens,
    text: {
      format: {
        type: "json_schema",
        name: "bsg03_v013",
        strict: true,
        schema: s.schema,
      },
    },
  };
}
function checkConfig(c, execution = false) {
  assert(
    c.reasoningEffort === "medium" && c.maxOutputTokens === 8192,
    "unapproved reasoning/token settings",
  );
  assert(
    c.providerTimeoutMs === 120000,
    "RC3 synthetic provider timeout is 120000ms; other deadline requires reviewed successor",
  );
  assert(
    c.requestedModelId === "gpt-6.3-astra" ||
      /^gpt-6\.3-astra-[\w.-]+$/.test(c.requestedModelId),
    "primary model mismatch",
  );
  assert(
    Array.isArray(c.allowedReturnedModelIds) &&
      c.allowedReturnedModelIds.length === 1 &&
      safeId(c.allowedReturnedModelIds[0]),
    "one explicitly approved returned model ID required",
  );
  assert(
    c.pricing?.tier === "standard-short" &&
      c.pricing.uncachedInputPerMillion === 8 &&
      c.pricing.cachedInputPerMillion === 0.4 &&
      c.pricing.outputPerMillion === 40,
    "pricing binding mismatch",
  );
  assert(
    typeof c.estimatedSpendCheckpointUsd === "number" &&
      Number.isFinite(c.estimatedSpendCheckpointUsd) &&
      c.estimatedSpendCheckpointUsd > 0,
    "spend checkpoint required",
  );
  assert(
    c.firstGenerationReview === true,
    "first generation checkpoint required",
  );
  if (execution) {
    assert(
      c.authorized === true && nonblank(c.authorizationId),
      "Management authorization missing",
    );
    assert(
      c.requestedModelId !== "gpt-6.3-astra" ||
        c.acceptAliasWithoutSnapshot === true,
      "alias requires explicit Management acceptance",
    );
  }
}
async function bounded(response, limit = 262144, signal) {
  assert(response.body, "empty response body");
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let s = "";
  try {
    while (true) {
      signal?.throwIfAborted();
      const { done, value } = await reader.read();
      signal?.throwIfAborted();
      if (done) return s + decoder.decode();
      limit -= value.byteLength;
      assert(limit >= 0, "response overflow");
      s += decoder.decode(value, { stream: true });
    }
  } catch (e) {
    void reader.cancel().catch(() => {});
    throw e;
  } finally {
    reader.releaseLock();
  }
}
function usage(envelope, c) {
  const u = envelope?.usage;
  const reasoning = u?.output_tokens_details?.reasoning_tokens ?? null;
  const cached = u?.input_tokens_details?.cached_tokens ?? null;
  if (
    !count(u?.input_tokens) ||
    !count(u?.output_tokens) ||
    (reasoning !== null &&
      (!count(reasoning) || reasoning > u.output_tokens)) ||
    (cached !== null && (!count(cached) || cached > u.input_tokens))
  ) {
    return {
      usageKnown: false,
      inputTokens: null,
      outputTokens: null,
      reasoningTokens: null,
      cachedInputTokens: null,
      estimatedUsd: null,
    };
  }
  const p = c.pricing;
  const discount = cached ?? 0;
  return {
    usageKnown: true,
    inputTokens: u.input_tokens,
    outputTokens: u.output_tokens,
    reasoningTokens: reasoning,
    cachedInputTokens: cached,
    estimatedUsd:
      ((u.input_tokens - discount) * p.uncachedInputPerMillion +
        discount * p.cachedInputPerMillion +
        u.output_tokens * p.outputPerMillion) /
      1e6,
  };
}
function recordsAt(out) {
  const p = path.join(out, "records");
  return fs.existsSync(p)
    ? fs
        .readdirSync(p)
        .filter((x) => x.endsWith(".json"))
        .sort()
        .map((x) => readJson(path.join(p, x)))
    : [];
}
function writeSummary(out, s, c, records) {
  const actual = [
    ...new Set(records.map((r) => r.actualModelId).filter(Boolean)),
  ];
  const unknown = records.filter((r) => !r.usageKnown).length;
  const total = records.reduce((n, r) => n + (r.estimatedUsd ?? 0), 0);
  const manifest = {
    authorized: c.authorizationId !== "synthetic",
    authorizationId: c.authorizationId,
    candidateCommit: process.env.CANDIDATE,
    campaignCommit: binding.campaignPublication,
    campaignVersion: s.plan.version,
    requestedModelId: c.requestedModelId,
    returnedModelIds: actual,
    requestedReasoning: c.reasoningEffort,
    maxOutputTokens: c.maxOutputTokens,
    source: binding.source,
    configurationDigest: hash(canonical(c)),
    campaignBlob: binding.source.campaign,
    actualGenerations: records.length,
    validatedGenerations: records.filter(
      (r) => r.validationStatus === "passed_mechanical",
    ).length,
    unknownUsageCount: unknown,
    estimatedKnownSpendUsd: total,
    all68MechanicallyValid:
      records.length === 68 &&
      records.every((r) => r.validationStatus === "passed_mechanical"),
    semanticQualification: "not_evaluated",
  };
  atomicWrite(path.join(out, "manifest.json"), json(manifest));
  atomicWrite(path.join(out, "records.json"), json(records));
  return manifest;
}
// Supplemental private diagnostics. Only decodeProvider and validatedResponse
// determine acceptance. Resolve semantic labels against the rejected object.
function explain(raw, s, evidence, message) {
  let envelope, output;
  try {
    envelope = s.v.strictParse(raw, 262144);
  } catch {
    return [{ stage: "provider-json", path: "$", condition: message }];
  }
  const index = envelope?.output?.findIndex?.((x) => x?.type === "message");
  const item = envelope?.output?.[index]?.content?.[0];
  if (
    envelope?.status !== "completed" ||
    !Array.isArray(envelope?.output) ||
    item?.type !== "output_text" ||
    message.startsWith("provider ") ||
    message === "unexpected output item"
  ) {
    return [
      {
        stage: "provider-envelope",
        path:
          envelope?.status !== "completed"
            ? "$.status"
            : index >= 0
              ? "$.output[" + index + "].content"
              : "$.output",
        condition: message,
      },
    ];
  }
  try {
    output = s.v.strictParse(item.text, 65536);
  } catch {
    return [
      {
        stage: "output-json",
        path: "$.output[" + index + "].content[0].text",
        condition: message,
      },
    ];
  }
  const errors = s.v.validate(output, s.schema, evidence);
  return errors.map((detail) => {
    const split = detail.indexOf(": ");
    const label = split < 0 ? "$" : detail.slice(0, split);
    const condition = split < 0 ? detail : detail.slice(split + 2);
    const paths = {
      constraint: "$.diagnosis.constraintEvidenceRefs",
      sequence: "$.sequence",
      disposition: "$.disposition",
      "solution IDs": "$.solutions",
      "diagnostic IDs": "$.diagnosis",
    };
    let path = label.startsWith("$")
      ? label
      : Object.hasOwn(paths, label)
        ? paths[label]
        : "$";
    if (!label.startsWith("$")) {
      for (const field of ["findings", "conflicts", "unknowns", "solutions"]) {
        const list =
          field === "solutions"
            ? output?.solutions
            : output?.diagnosis?.[field];
        if (!Array.isArray(list)) continue;
        const i = list.findIndex((x) => x?.id === label);
        if (i >= 0)
          path =
            (field === "solutions" ? "$" : "$.diagnosis") +
            "." +
            field +
            "[" +
            i +
            "]";
      }
      if (
        condition.includes("evidence") &&
        label !== "constraint" &&
        path.startsWith("$.diagnosis.")
      )
        path += ".evidenceRefs";
    }
    return {
      stage: label.startsWith("$") ? "schema-or-bound" : "semantic",
      path,
      condition,
      detail,
    };
  });
}
async function execute(s, c, out, preflight, continuationId) {
  assert(!continuationId, "continuation prohibited");
  const continueAfterFirst = false;
  checkConfig(c, true);
  assert(
    !s.differences.length || c.acceptRegistryOrderOnlyDifferences === true,
    "registry order differences require Management acceptance",
  );
  assert(
    preflight.modelId === c.requestedModelId &&
      preflight.httpStatus === 200 &&
      preflight.configDigest === hash(canonical(c)) &&
      Date.now() - Date.parse(preflight.checkedAt) < 86400000 &&
      Date.now() >= Date.parse(preflight.checkedAt),
    "matching fresh authenticated preflight required",
  );
  const secret = key();
  fs.mkdirSync(out, { recursive: true, mode: 0o700 });
  assert(
    (fs.statSync(out).mode & 0o077) === 0,
    "evidence directory must be private (0700)",
  );
  const lock = path.join(out, "run.lock");
  privateWrite(lock, json({ startedAt: new Date().toISOString() }));
  try {
    const journal = path.join(out, "dispatch.ndjson"),
      recordsDir = path.join(out, "records");
    fs.mkdirSync(recordsDir, { recursive: true, mode: 0o700 });
    const configPath = path.join(out, "approved-config.json");
    if (fs.existsSync(configPath)) {
      assert(
        canonical(readJson(configPath)) === canonical(c),
        "configuration changed",
      );
    } else privateWrite(configPath, json(c));
    let records = recordsAt(out);
    let attempts = fs.existsSync(journal)
      ? fs
          .readFileSync(journal, "utf8")
          .trim()
          .split("\n")
          .filter(Boolean)
          .map(JSON.parse)
      : [];
    assert(
      new Set(attempts.map((a) => a.generationId)).size === attempts.length,
      "duplicate dispatch journal",
    );
    assert(
      attempts.length === records.length &&
        attempts.every((a) =>
          records.some(
            (r) =>
              r.generationId === a.generationId &&
              r.executionId === a.executionId,
          ),
        ),
      "unresolved dispatch: do not retry; Management reconciliation required",
    );
    assert(
      records.every(
        (r) =>
          r.validationStatus === "passed_mechanical" &&
          !r.failure &&
          r.usageKnown &&
          c.allowedReturnedModelIds.includes(r.actualModelId),
      ),
      "existing failure: stop and return evidence",
    );
    for (const r of records) {
      const g = s.plan.generations.find((x) => x.id === r.generationId),
        f = g && s.fBy.get(g.fixtureId);
      assert(
        f &&
          r.fixtureId === f.id &&
          r.authorizationId === c.authorizationId &&
          r.candidateCommit === process.env.CANDIDATE &&
          canonical(r.source) === canonical(binding.source) &&
          r.inputDigest === hash(canonical(f.payload)) &&
          r.requestDigest === hash(JSON.stringify(requestBody(f, c, s))) &&
          r.rawProviderDigest === hash(r.rawProviderResponse),
        "existing record binding mismatch",
      );
      const decoded = s.v.decodeProvider(
        r.rawProviderResponse,
        s.schema,
        f.payload.evidence,
      );
      assert(
        r.outputDigest === hash(canonical(decoded)) &&
          canonical(decoded) === canonical(r.validatedOutput),
        "existing result integrity mismatch",
      );
    }
    if (records.length && continueAfterFirst) {
      privateAppend(
        path.join(out, "continuation.ndjson"),
        JSON.stringify({
          authorizationId: continuationId,
          recordCount: records.length,
          at: new Date().toISOString(),
        }) + "\n",
      );
    }
    if (records.length === 1 && !continueAfterFirst) {
      console.log("First generation review required; no new call.");
      return;
    }
    if (records.length > 1 && !continueAfterFirst) {
      throw Error("continuation approval flag required");
    }
    for (const g of s.plan.generations.slice(0, 1)) {
      assert(g.id === "QF-01#1", "assignment");
      if (records.some((r) => r.generationId === g.id)) continue;
      const known = records.reduce((n, r) => n + (r.estimatedUsd ?? 0), 0);
      if (known >= c.estimatedSpendCheckpointUsd) {
        console.log("Spend checkpoint reached; no new call.");
        break;
      }
      const f = s.fBy.get(g.fixtureId),
        body = requestBody(f, c, s),
        bodyText = JSON.stringify(body),
        executionId = randomUUID(),
        startedAt = new Date().toISOString();
      privateAppend(
        journal,
        JSON.stringify({
          generationId: g.id,
          executionId,
          startedAt,
          requestDigest: hash(bodyText),
        }) + "\n",
      );
      const record = {
        generationId: g.id,
        fixtureId: f.id,
        executionId,
        receiptId: randomUUID(),
        continuationAuthorizationId: continuationId || null,
        evidenceKind:
          c.authorizationId === "synthetic"
            ? "synthetic_selftest"
            : "live_provider",
        authorizationId: c.authorizationId,
        candidateCommit: process.env.CANDIDATE,
        source: binding.source,
        requestedModelId: c.requestedModelId,
        requestedReasoning: c.reasoningEffort,
        maxOutputTokens: c.maxOutputTokens,
        inputDigest: hash(canonical(f.payload)),
        currentInputDigest: s.payloads.find((p) => p.fixtureId === f.id)
          .currentInputDigest,
        requestDigest: hash(bodyText),
        startedAt,
        actualModelId: null,
        providerResponseId: null,
        providerRequestId: null,
        httpStatus: null,
        returnedServiceTier: null,
        returnedReasoning: null,
        returnedMaxOutputTokens: null,
        rawProviderResponse: null,
        rawProviderDigest: null,
        outputDigest: null,
        validatedOutput: null,
        refused: null,
        truncated: null,
        validationStatus: "not_run",
        failure: null,
        ...usage(null, c),
      };
      let stage = "transport";
      const signal = AbortSignal.timeout(c.providerTimeoutMs);
      try {
        const response = await fetch("https://api.openai.com/v1/responses", {
          method: "POST",
          redirect: "error",
          signal,
          headers: {
            Authorization: "Bearer " + secret,
            "Content-Type": "application/json",
          },
          body: bodyText,
        });
        record.httpStatus = response.status;
        record.providerRequestId = safeId(response.headers.get("x-request-id"));
        stage = "response-body";
        const raw = await bounded(response, 262144, signal);
        assert(!raw.includes(secret), "credential-like output");
        record.rawProviderResponse = raw;
        record.rawProviderDigest = hash(raw);
        stage = response.ok ? "provider-json" : "http";
        if (!response.ok) record.failure = "PROVIDER_HTTP_ERROR";
        {
          const envelope = s.contracts.parseStrictJSON(raw);
          record.actualModelId = safeId(envelope.model);
          record.providerResponseId = safeId(envelope.id);
          record.returnedServiceTier = safeId(envelope.service_tier);
          record.returnedReasoning = safeId(envelope.reasoning?.effort);
          record.returnedMaxOutputTokens = count(envelope.max_output_tokens)
            ? envelope.max_output_tokens
            : null;
          Object.assign(record, usage(envelope, c));
          record.refused =
            Array.isArray(envelope.output) &&
            envelope.output.some(
              (x) =>
                x.type === "message" &&
                Array.isArray(x.content) &&
                x.content.some((y) => y.type === "refusal"),
            );
          record.truncated =
            envelope.status === "incomplete" ||
            envelope.incomplete_details != null;
          if (!response.ok) {
            record.failure = "PROVIDER_HTTP_ERROR";
          } else if (
            !c.allowedReturnedModelIds.includes(record.actualModelId)
          ) {
            record.failure = "MODEL_ID_MISMATCH";
          } else if (
            (record.returnedReasoning !== null &&
              record.returnedReasoning !== c.reasoningEffort) ||
            (record.returnedMaxOutputTokens !== null &&
              record.returnedMaxOutputTokens !== c.maxOutputTokens) ||
            (record.returnedServiceTier !== null &&
              !["default", "standard", "auto"].includes(
                record.returnedServiceTier,
              ))
          ) {
            record.failure = "PROVIDER_SETTINGS_MISMATCH";
          } else {
            stage = "decode";
            const value = s.v.decodeProvider(raw, s.schema, f.payload.evidence);
            stage = "database-compatibility";
            assert(
              !JSON.stringify(value).match(/(?<!\\)(?:\\\\)*\\u0000/),
              "NUL incompatible with jsonb",
            );
            const prepared = s.preparedBy.get(f.id),
              id = randomUUID();
            stage = "response-contract";
            validatedResponse(
              {
                contractVersion: "0.1.3",
                assessmentVersion: "1",
                requestId: id,
                snapshotId: id,
                snapshotDigest: prepared.snapshotDigest,
                persistenceStatus: "stored",
                generationStatus: "complete",
                intelligenceStatus: "complete",
                results: prepared.results,
                intelligence: value,
                mode: "ai",
                failureCode: null,
                retryAfterSeconds: null,
              },
              prepared,
            );
            record.validatedOutput = value;
            record.outputDigest = hash(canonical(value));
            record.validationStatus = "passed_mechanical";
            if (!record.usageKnown) record.failure = "USAGE_UNKNOWN";
            else if (record.outputTokens > c.maxOutputTokens) {
              record.failure = "TOKEN_LIMIT_EXCEEDED";
            } else if (!record.providerResponseId || !record.providerRequestId)
              record.failure = "MISSING_RECEIPT_ID";
          }
        }
      } catch (e) {
        record.diagnostics = [
          { stage, path: "$", condition: String(e.message) },
        ];
        if (stage === "decode") {
          try {
            const issues = explain(
              record.rawProviderResponse,
              s,
              f.payload.evidence,
              String(e.message),
            );
            if (issues.length) record.diagnostics = issues;
          } catch {
            /* preserve the original decoder error */
          }
        }
        record.failure ??= signal.aborted
          ? "PROVIDER_TIMEOUT"
          : "PROVIDER_OR_OUTPUT_FAILURE";
        record.validationStatus =
          record.rawProviderResponse === null ? "not_run" : "rejected";
      }
      if (record.failure && !record.diagnostics) {
        record.diagnostics = [
          {
            stage: stage === "http" ? "http" : "provider-metadata",
            path: "$",
            condition: record.failure,
          },
        ];
      }
      record.endedAt = new Date().toISOString();
      record.latencyMs =
        Date.parse(record.endedAt) - Date.parse(record.startedAt);
      privateWrite(
        path.join(recordsDir, g.id.replace("#", "_") + ".json"),
        json(record),
      );
      records.push(record);
      const summary = writeSummary(out, s, c, records);
      console.log(
        JSON.stringify({
          generationId: g.id,
          validation: record.validationStatus,
          failure: record.failure,
          latencyMs: record.latencyMs,
          estimatedKnownSpendUsd: summary.estimatedKnownSpendUsd,
          unknownUsageCount: summary.unknownUsageCount,
        }),
      );
      if (
        record.failure ||
        record.validationStatus !== "passed_mechanical" ||
        !record.usageKnown
      ) {
        console.log("Stopped; no retry. Management review required.");
        break;
      }
      if (records.length === 1) {
        console.log(
          "First generation complete. Stop for Management compatibility review; no extra generation.",
        );
        break;
      }
    }
  } finally {
    fs.unlinkSync(lock);
  }
}
async function preflight(c, file) {
  checkConfig(c);
  const secret = key();
  const r = await fetch(
    "https://api.openai.com/v1/models/" +
      encodeURIComponent(c.requestedModelId),
    {
      method: "GET",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
      headers: { Authorization: "Bearer " + secret },
    },
  );
  let id = null;
  if (r.ok) {
    const raw = await bounded(r, 65536);
    const v = JSON.parse(raw);
    id = safeId(v.id);
  } else void r.body?.cancel();
  const result = {
    checkedAt: new Date().toISOString(),
    httpStatus: r.status,
    modelId: id,
    requestId: safeId(r.headers.get("x-request-id")),
    configDigest: hash(canonical(c)),
    inferenceCalls: 0,
  };
  privateWrite(file, json(result));
  assert(
    r.ok && id === c.requestedModelId,
    "model retrieval did not confirm access",
  );
  console.log(
    "Model retrieval succeeded; strict schema acceptance still untested.",
  );
}
async function main() {
  if (mode === "--self-test") {
    const c = readJson(path.join(here, "config.proposed.json"));
    checkConfig(c);
    assert(
      blob(Buffer.from("hello\n")) ===
        "ce013625030ba8dba906f756967f9e9ca394464a",
      "git blob digest",
    );
    assert(
      canonical({ z: 1, a: [{ z: 2, a: 3 }] }) ===
        '{"a":[{"a":3,"z":2}],"z":1}',
      "canonical",
    );
    assert(
      usage(
        {
          usage: {
            input_tokens: 1000,
            output_tokens: 1000,
            input_tokens_details: { cached_tokens: 100 },
            output_tokens_details: { reasoning_tokens: 400 },
          },
        },
        c,
      ).estimatedUsd === 0.04724,
      "cost",
    );
    assert(
      !usage(
        {
          usage: {
            input_tokens: 1,
            output_tokens: 2,
            output_tokens_details: { reasoning_tokens: 3 },
          },
        },
        c,
      ).usageKnown,
      "invalid usage",
    );
    assert(
      (await bounded(new Response("hello"), 5)) === "hello",
      "bounded read",
    );
    let failed = false;
    try {
      await bounded(new Response("hello"), 4);
    } catch {
      failed = true;
    }
    assert(failed, "overflow");
    failed = false;
    try {
      checkConfig(c, true);
    } catch {
      failed = true;
    }
    assert(failed, "authorization gate");
    console.log(
      "7/7 runner helper self-tests passed; no provider or pinned fixture execution.",
    );
    return;
  }
  if (mode === "--help") {
    console.log(
      "Modes: --self-test | --prepare --repo PATH --out FILE | --preflight --config FILE --out FILE | --execute --repo PATH --config FILE --preflight FILE --out DIR",
    );
    return;
  }
  if (mode === "--preflight") {
    assert(opt("--config") && opt("--out"), "config/out required");
    await preflight(readJson(opt("--config")), opt("--out"));
    return;
  }
  assert(
    ["--prepare", "--execute"].includes(mode) && opt("--repo") && opt("--out"),
    "invalid mode or missing repo/out",
  );
  const s = await load(opt("--repo"));
  {
    if (mode === "--prepare") {
      privateWrite(
        opt("--out"),
        json({
          status: "offline_prepared",
          source: binding,
          campaignSHA256: hash(JSON.stringify(s.plan) + "\n"),
          firstRequestSHA256: hash(
            JSON.stringify(
              requestBody(
                s.fBy.get("QF-01"),
                readJson(path.join(here, "config.proposed.json")),
                s,
              ),
            ),
          ),
          fixtureCount: s.plan.fixtures.length,
          generationCount: s.plan.generations.length,
          comparisonCount: s.plan.comparisons.length,
          groups: s.groups,
          registryOrderOnlyDifferences: s.differences,
          payloadDigests: s.payloads,
          actualGenerations: 0,
        }),
      );
      console.log(
        "Pinned inputs verified; offline preparation complete. No provider calls.",
      );
      return;
    }
    assert(opt("--config") && opt("--preflight"), "config/preflight required");
    await execute(
      s,
      readJson(opt("--config")),
      opt("--out"),
      readJson(opt("--preflight")),
      opt("--continuation-authorization"),
    );
  }
}
main().catch((e) => {
  const msg = String(e?.message ?? "error");
  const secret = process.env.OPENAI_API_KEY;
  console.error(
    "IQ-06 blocked:",
    secret && msg.includes(secret) ? "redacted" : msg.slice(0, 240),
  );
  process.exitCode = 1;
});
