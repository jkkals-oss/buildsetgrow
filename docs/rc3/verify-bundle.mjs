// Run with deno run --no-prompt --allow-read=/absolute/path/to docs/rc3/verify-bundle.mjs /absolute/path/to/index.ts
// No real environment reads, network requests or server sockets.
const entry = Deno.args[0];
let handle,
  calls = 0;
globalThis.fetch = () => {
  calls++;
  throw Error("unexpected network");
};
Deno.env.get = (name) => (name === "ASSESSMENT_INGRESS_ENABLED" ? "true" : "");
Deno.serve = (fn) => {
  handle = fn;
};
await import("file://" + entry);
const req = new Request("https://local.invalid", { method: "POST", body: "{" });
const response = await handle(req);
if (
  response.status !== 503 ||
  (await response.json()).error.code !== "SERVICE_UNAVAILABLE" ||
  req.bodyUsed ||
  calls
)
  throw Error("containment failure");
console.log(
  "Standalone bundle loaded. Closed before parsing, zero network calls.",
);
