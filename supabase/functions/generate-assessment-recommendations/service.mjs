import {
  ContractError,
  parseStrictJSON,
  version as legacyVersion,
} from "../../../shared/assessment/v1/contracts.mjs";
import {
  version as currentVersion,
  intelligenceInput,
  personalizationEligible,
  prepare,
} from "../../../shared/assessment/v1/ranges.mjs";
import {
  binding,
  validatedResponse,
} from "../../../shared/assessment/v1/authority.mjs";

// Compare the exact UTF-8 Git blob before enabling a generation claim.
async function verified(prompt, expected) {
  if (!prompt) return false;
  const encoder = new TextEncoder();
  const size = encoder.encode(prompt).length;
  const hash = await crypto.subtle.digest(
    "SHA-1",
    encoder.encode("blob " + size + "\0" + prompt),
  );
  return (
    Array.from(new Uint8Array(hash), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("") === expected
  );
}
class Overflow extends Error {}
// Never trust Content-Length. Cancel before decoding excess bytes.
async function read(body, limit, signal) {
  const reader = body.getReader(),
    decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let text = "";
  const cancel = () => {
    void reader.cancel().catch(() => {});
  };
  signal.addEventListener("abort", cancel, { once: true });
  try {
    while (true) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      if (done) return text + decoder.decode();
      limit -= value.byteLength;
      if (limit < 0) throw new Overflow();
      text += decoder.decode(value, { stream: true });
    }
  } catch (e) {
    cancel();
    throw e;
  } finally {
    signal.removeEventListener("abort", cancel);
  }
}

export function database(url, key) {
  return async (p, deadline) => {
    const signal = AbortSignal.any([deadline, AbortSignal.timeout(5000)]);
    const response = await fetch(new URL("/rest/v1/rpc/assessment_v013", url), {
      method: "POST",
      redirect: "error",
      signal,
      headers: {
        apikey: key,
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p }),
    });
    if (!response.ok) {
      void response.body?.cancel();
      throw Error();
    }
    return parseStrictJSON(await read(response.body, 262144, signal));
  };
}

export function responses(key) {
  return (body, signal) =>
    fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      redirect: "error",
      signal,
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
}

const identifier = (x) =>
  typeof x === "string" && /^[\w.:-]{1,160}$/.test(x) ? x : null;
function usage(u) {
  const count = (x) => Number.isInteger(x) && x >= 0 && x <= 2147483647;
  const reasoning = u?.output_tokens_details?.reasoning_tokens;
  if (
    count(u?.input_tokens) &&
    count(u.output_tokens) &&
    (reasoning == null || (count(reasoning) && reasoning <= u.output_tokens))
  ) {
    return { input: u.input_tokens, output: u.output_tokens, reasoning };
  }
}

async function generate(provider, prompt, input, claim, deadline) {
  const { schema, decodeProvider } = binding(input.intelligenceVersion);
  const meta = {};
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), claim.timeout);
  const signal = AbortSignal.any([controller.signal, deadline]);
  try {
    const request = {
      model: claim.model,
      instructions: prompt,
      input: JSON.stringify(input),
      store: false,
      service_tier: "default",
      reasoning: { effort: claim.effort },
      max_output_tokens: claim.tokens,
      text: {
        format: {
          type: "json_schema",
          name:
            input.intelligenceVersion === legacyVersion
              ? "bsg03_v012"
              : "bsg03_v014",
          strict: true,
          schema,
        },
      },
    };
    // No dispatch beyond the reviewed short-text tariff envelope.
    if (
      claim.tariff !== "astra-standard-v1" ||
      claim.model !== "gpt-6.3-astra" ||
      claim.tokens !== 8192 ||
      claim.timeout !== 120000 ||
      claim.lifetime !== 135000 ||
      new TextEncoder().encode(JSON.stringify(request)).length > 28672
    )
      throw Error("Unpriced request");
    const response = await Promise.race([
      provider(request, signal),
      new Promise((_, reject) =>
        signal.addEventListener("abort", () => reject(Error()), { once: true }),
      ),
    ]);
    meta.received = true;
    meta.providerId = identifier(response.headers.get("x-request-id"));
    if (!response.ok) {
      void response.body?.cancel();
      return { ...meta, failure: "PROVIDER_ERROR" };
    }
    const raw = await read(response.body, 262144, signal);
    try {
      const envelope = parseStrictJSON(raw);
      meta.returnedModel = identifier(envelope.model);
      meta.usage = usage(envelope.usage);
      const d = envelope.usage?.input_tokens_details;
      const writes = d?.cache_write_tokens_details;
      if (
        meta.usage &&
        envelope.status === "completed" &&
        envelope.service_tier === "default" &&
        envelope.model === claim.model &&
        envelope.usage.total_tokens === meta.usage.input + meta.usage.output &&
        [
          d?.cached_tokens,
          d?.cache_write_tokens,
          writes?.ttl_30m_tokens,
          writes?.ttl_12h_tokens,
        ].every((x) => Number.isSafeInteger(x) && x >= 0) &&
        writes.ttl_30m_tokens + writes.ttl_12h_tokens ===
          d.cache_write_tokens &&
        d.cached_tokens + d.cache_write_tokens <= meta.usage.input
      ) {
        meta.billing = {
          cached: d.cached_tokens,
          short: writes.ttl_30m_tokens,
          long: writes.ttl_12h_tokens,
        };
      }
      if (
        envelope.status !== "completed" ||
        envelope.error != null ||
        envelope.incomplete_details != null
      ) {
        return { ...meta, failure: "PROVIDER_ERROR" };
      }
      const output = decodeProvider(raw, schema, input.evidence);
      // PostgreSQL jsonb cannot represent U+0000.
      if (JSON.stringify(output).match(/(?<!\\)(?:\\\\)*\\u0000/)) {
        throw Error();
      }
      return { ...meta, output };
    } catch {
      return { ...meta, failure: "INVALID_OUTPUT" };
    }
  } catch (e) {
    return {
      ...meta,
      failure: signal.aborted
        ? "PROVIDER_TIMEOUT"
        : e instanceof Overflow || (meta.received && e instanceof TypeError)
          ? "INVALID_OUTPUT"
          : "PROVIDER_ERROR",
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function pseudonym(identity, secret) {
  if (!identity || !secret) return null;
  const utf8 = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    utf8.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return Array.from(
    new Uint8Array(
      await crypto.subtle.sign("HMAC", key, utf8.encode(identity)),
    ),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}

export function service({
  rpc,
  provider,
  prompt: legacyPrompt,
  prompt013 = "",
  prompt014 = "",
  origins,
  secret = undefined,
  overallMs = 25000,
  ingress = true,
}) {
  // Identity can only come from a separately verified transport, never request headers.
  return async (req, verifiedIdentity = undefined) => {
    let version = legacyVersion;
    const started = performance.now();
    const controller = new AbortController();
    const deadline = controller.signal;
    const check = () => {
      if (performance.now() - started >= overallMs) controller.abort();
      deadline.throwIfAborted();
    };
    const headers = new Headers({
      "Cache-Control": "no-store",
      Vary: "Origin",
    });
    const fail = (status, code) => {
      const error = { code };
      if (status === 429) {
        headers.set("Retry-After", "60");
        error.retryAfterSeconds = 60;
      }
      return Response.json(
        { contractVersion: version, error },
        {
          status,
          headers,
        },
      );
    };
    const execute = async () => {
      if (ingress !== true) return fail(503, "SERVICE_UNAVAILABLE");
      const origin = req.headers.get("origin");
      if (origin !== null) {
        if (
          ![
            "https://buildsetgrow.com",
            "https://www.buildsetgrow.com",
          ].includes(origin) ||
          !origins?.includes(origin)
        )
          return fail(403, "ORIGIN_NOT_ALLOWED");
        headers.set("Access-Control-Allow-Origin", origin);
        headers.set("Access-Control-Expose-Headers", "Retry-After");
      }
      if (req.method === "OPTIONS") {
        headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
        headers.set(
          "Access-Control-Allow-Headers",
          "Content-Type, Authorization, Apikey, X-Client-Info",
        );
        return new Response(null, { headers, status: 204 });
      }
      if (req.method !== "POST") return fail(405, "METHOD_NOT_ALLOWED");
      if (
        !/^application\/json(?:\s*;\s*charset\s*=\s*"?utf-8"?)?$/i.test(
          req.headers.get("content-type") || "",
        )
      )
        return fail(415, "UNSUPPORTED_MEDIA_TYPE");
      let prepared;
      try {
        const raw = parseStrictJSON(
          await read(
            req.body,
            16384,
            AbortSignal.any([deadline, AbortSignal.timeout(5000)]),
          ),
        );
        if ([currentVersion, "0.1.3"].includes(raw?.contractVersion))
          version = raw.contractVersion;
        prepared = await prepare(raw);
      } catch (e) {
        if (e instanceof Overflow) return fail(413, "BODY_TOO_LARGE");
        if (e instanceof ContractError && e.code !== "INVALID_REQUEST") {
          return fail(422, e.code);
        }
        return fail(400, "INVALID_REQUEST");
      }
      try {
        const {
          request,
          capabilityDigest: key,
          requestFingerprint: fingerprint,
          results,
          snapshotDigest: snapshot,
        } = prepared;
        const { artifacts } = binding(version);
        const prompt =
          version === legacyVersion
            ? legacyPrompt
            : version === currentVersion
              ? prompt014
              : prompt013;
        const configured =
          version === currentVersion &&
          personalizationEligible(request.answers) &&
          !!provider &&
          (await verified(prompt, artifacts.promptBlob));
        const input = intelligenceInput(prepared);
        const client = await pseudonym(verifiedIdentity, secret);
        check();
        let row = await rpc(
          {
            op: request.intent,
            key,
            fingerprint,
            snapshot,
            answers: request.answers,
            confirmed: request.highHoursConfirmed,
            results,
            configured,
            version,
            artifacts,
            client,
          },
          deadline,
        );
        check();
        if (row.error) {
          const status = {
            RATE_LIMITED: 429,
            RECOVERY_UNAVAILABLE: 404,
            ASSESSMENT_EXPIRED: 409,
            IDEMPOTENCY_CONFLICT: 409,
          }[row.error];
          if (typeof status !== "number") throw Error();
          return fail(status, row.error);
        }
        const project = (row) => {
          const { id, status, failure, output } = row;
          const active = ["generating", "pending"].includes(status);
          const intelligenceStatus =
            status !== "failed"
              ? status
              : failure === "AI_DISABLED"
                ? "disabled"
                : failure === "INVALID_OUTPUT"
                  ? "rejected"
                  : "unavailable";
          return validatedResponse(
            {
              contractVersion: version,
              assessmentVersion: "1",
              requestId: id,
              snapshotId: id,
              snapshotDigest: row.snapshot,
              persistenceStatus: "stored",
              generationStatus: status,
              intelligenceStatus,
              results: row.results,
              intelligence: output,
              mode: status === "complete" ? "ai" : "deterministic",
              failureCode: failure,
              retryAfterSeconds: active ? 2 : null,
            },
            prepared,
          );
        };
        if (row.claim) {
          if (
            !configured ||
            request.intent !== "submit" ||
            project(row).generationStatus !== "generating"
          )
            throw Error();
          check();
          const outcome = await generate(
            provider,
            prompt,
            input,
            row.claim,
            deadline,
          );
          check();
          if (outcome.output) {
            try {
              project({ ...row, status: "complete", output: outcome.output });
            } catch {
              delete outcome.output;
              outcome.failure = "INVALID_OUTPUT";
            }
          }
          check();
          const saved = await rpc(
            {
              op: "finish",
              version,
              key,
              id: row.id,
              snapshot,
              attempt: row.claim.attempt,
              ...outcome,
            },
            deadline,
          );
          check();
          if (saved.id !== row.id) throw Error();
          row = saved;
        }
        const body = project(row);
        return Response.json(body, {
          headers,
          status: body.retryAfterSeconds ? 202 : 200,
        });
      } catch {
        return fail(503, "SERVICE_UNAVAILABLE");
      }
    };
    // Bound even adapters that ignore abort. Never dispatch a subsequent stage
    // after expiry. An interrupted write has an unknown commit outcome.
    let timer;
    try {
      const expiry = new Promise((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(Error());
        }, overallMs);
      });
      const response = await Promise.race([execute(), expiry]);
      check();
      return response;
    } catch {
      return fail(503, "SERVICE_UNAVAILABLE");
    } finally {
      clearTimeout(timer);
    }
  };
}
