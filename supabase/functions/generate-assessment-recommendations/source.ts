import { database, responses, service } from "./service.mjs";

const env = (name: string) => Deno.env.get(name)?.trim() || "";
const origin = env("ASSESSMENT_VERIFIED_ORIGINS");
const enabled = Deno.env.get("ASSESSMENT_INGRESS_ENABLED") === "true" &&
  ["https://buildsetgrow.com", "https://www.buildsetgrow.com"].includes(origin);
const budget = Number(env("ASSESSMENT_OVERALL_MS"));
const apiKey = enabled && budget === 140000 &&
    Deno.env.get("ASSESSMENT_PROVIDER_ENABLED") === "true"
  ? env("OPENAI_API_KEY")
  : "";
const prompt = await Deno.readTextFile(
  new URL("../../../shared/intelligence/v0.1.2/prompt.md", import.meta.url),
).catch(() => "");
const handle = service({
  ingress: enabled,
  overallMs: Number.isSafeInteger(budget) && budget > 0 && budget <= 140000
    ? budget
    : 25000,
  rpc: database(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY")),
  provider: apiKey ? responses(apiKey) : undefined,
  prompt,
  prompt014: await Deno.readTextFile(
    new URL("../../../shared/intelligence/v0.1.4/prompt.md", import.meta.url),
  ).catch(() => ""),
  prompt013: await Deno.readTextFile(
    new URL("../../../shared/intelligence/v0.1.3/prompt.md", import.meta.url),
  ).catch(() => ""),
  origins: [origin],
});
// Managed gateway identity is unverified. Use global limits only.
Deno.serve((req) => {
  if (enabled && !req.headers.has("origin")) {
    return Response.json({
      contractVersion: "0.1.3",
      error: { code: "ORIGIN_NOT_ALLOWED" },
    }, { status: 403, headers: { "Cache-Control": "no-store", Vary: "Origin" } });
  }
  return handle(req);
});
