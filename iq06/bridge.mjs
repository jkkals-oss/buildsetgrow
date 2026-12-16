// The pinned CLI receives only a placeholder. Transfer one request on private
// process pipes. No network fallback, redirects, continuation or second request.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
let used = false;
globalThis.fetch = async (url, init) => {
  assert.equal(used, false);
  used = true;
  assert.equal(init.redirect, "error");
  init.signal.throwIfAborted();
  const method = init.method ?? "GET";
  const started = performance.now();
  process.stdout.write(
    JSON.stringify({ method, url, body: init.body ?? null }) + "\n",
  );
  const reply = JSON.parse(readFileSync(0, "utf8"));
  // readFileSync blocks the timer queue. Check elapsed time before accepting a reply.
  assert(performance.now() - started < (method === "GET" ? 10000 : 120000));
  if (reply.error) throw Error("transport stopped");
  return new Response(Buffer.from(reply.data, "base64"), {
    status: reply.status,
    headers: reply.id ? { "x-request-id": reply.id } : {},
  });
};
globalThis.iqBridge = true;
