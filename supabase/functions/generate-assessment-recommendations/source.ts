import { database, responses, service } from "./service.mjs";

const env = (name: string) => Deno.env.get(name)?.trim() || "";
const apiKey = env("OPENAI_API_KEY");
const prompt = await Deno.readTextFile(
  new URL("../../../shared/intelligence/v0.1.2/prompt.md", import.meta.url),
).catch(() => "");
const budget = Number(env("ASSESSMENT_OVERALL_MS"));
const handle = service({
  ingress: Deno.env.get("ASSESSMENT_INGRESS_ENABLED") === "true",
  overallMs: Number.isSafeInteger(budget) && budget > 0 && budget <= 145000
    ? budget
    : 25000,
  rpc: database(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY")),
  provider: apiKey ? responses(apiKey) : undefined,
  prompt,
  prompt013: await Deno.readTextFile(
    new URL("../../../shared/intelligence/v0.1.3/prompt.md", import.meta.url),
  ).catch(() => ""),
  origins: env("ASSESSMENT_VERIFIED_ORIGINS").split(",").map((x) => x.trim()),
});
// Managed gateway identity is unverified. Use global limits only.
Deno.serve((req) => handle(req));
