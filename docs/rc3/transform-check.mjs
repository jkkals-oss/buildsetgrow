// Static verification of the dev-transform fix: replicate the Vite serve-time
// transform on authority.mjs and confirm the result has no import attributes.
import { readFileSync } from "node:fs";
const code = readFileSync("shared/assessment/v1/authority.mjs", "utf8");
const hasAttributes = /with\s*\{\s*type:\s*"json"/.test(code);
const transformed = code.replace(/(from\s+"[^"]+\.json")\s+with\s*\{\s*type:\s*"json",?\s*\}/g, "$1");
console.log("source has import attributes:", hasAttributes);
console.log("transform strips all attributes:", !/with\s*\{/.test(transformed));
const config = readFileSync("vite.config.ts", "utf8");
console.log("plugin targets authority.mjs only:", config.includes("shared/assessment/v1/authority.mjs"));
console.log("plugin regex present:", config.includes('replace(/(from\\s+"[^"]+\\.json")\\s+with\\s*\\{\\s*type:\\s*"json",?\\s*\\}/g'));
