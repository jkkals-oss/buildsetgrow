import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync as read } from "node:fs";
import {
  prepare,
  intelligenceInput,
} from "../../../shared/assessment/v1/rc3.mjs";
const json = (p) => JSON.parse(read(p));
const integration = json("shared/assessment/v1/integration.json");
const dir = "shared/intelligence/v0.1.3/";
const hash = (data, alg = "sha256") =>
  createHash(alg).update(data).digest("hex");
for (const [path, id] of Object.entries(integration.files)) {
  const b = read(path);
  assert.equal(
    hash(Buffer.concat([Buffer.from("blob " + b.length + "\0"), b]), "sha1"),
    id,
    path,
  );
}
const runtime = integration.runtime["0.1.3"];
for (const [key, file] of Object.entries({
  promptBlob: "prompt.md",
  validatorBlob: "validate.mjs",
  schemaBlob: "output.schema.json",
}))
  assert.equal(runtime[key], integration.files[dir + file]);
assert.deepEqual(json(dir + "bindings.json").runtime, runtime);
assert.ok(
  read("supabase/migrations/20261218000000_commercial_binding.sql", "utf8")
    .replaceAll(" ", "")
    .includes(JSON.stringify(runtime)),
);
const request = json("bolt/request.json");
assert.equal(request.instructions, read("bolt/prompt.md", "utf8"));
assert.equal(
  request.input,
  JSON.stringify(
    intelligenceInput(await prepare(json("bolt/assessment.json"))),
  ),
);
assert.deepEqual(request.text.format.schema, json(dir + "output.schema.json"));
request.instructions = read(dir + "prompt.md", "utf8");
const digest = hash(JSON.stringify(request));
console.log("Offline grape request SHA-256", digest);
assert.equal(digest, read("docs/rc3/commercial/request.sha256", "utf8").trim());
