import { database, responses, service } from "./service.mjs";

const env = (name: string) => Deno.env.get(name)?.trim() || "";
const apiKey = env("OPENAI_API_KEY");
const prompt = await Deno.readTextFile(
  new URL("../../../shared/intelligence/v0.1.2/prompt.md", import.meta.url),
).catch(() => "");
const handle = service({
  rpc: database(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY")),
  provider: apiKey ? responses(apiKey) : undefined,
  prompt,
  origins: env("ASSESSMENT_VERIFIED_ORIGINS").split(",").map((x) => x.trim()),
});
// Managed gateway identity is unverified. Use global limits only.
Deno.serve((req) => handle(req));
