import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
const credential =
  /sk-(?:proj-)?[a-zA-Z0-9_-]{24,}|sb_secret_[\w-]{16,}|eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+|-----BEGIN [A-Z ]*PRIVATE KEY-----|OPENAI_API_KEY|SUPABASE_SERVICE_ROLE_KEY/;
let count = 0;
function scan(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) scan(file);
    else {
      const content = readFileSync(file, "latin1");
      assert.ok(!credential.test(content), "Possible credential in " + file);
      assert.ok(
        !file.endsWith(".map") && !content.includes("sourceMappingURL=data:"),
        "Unexpected source map",
      );
      count++;
    }
  }
}
scan("dist");
console.log({ scanned: count });
