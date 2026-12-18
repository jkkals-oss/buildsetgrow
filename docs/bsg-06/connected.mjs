import { completeForm } from "./form.mjs";
import { journeys } from "./harness.mjs";
import { service } from "../../supabase/functions/generate-assessment-recommendations/service.mjs";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { userInfo } from "node:os";
import assert from "node:assert/strict";
const { Client } = createRequire(import.meta.url)("pg");
const host = process.argv[2];
assert.match(host, /^\/tmp\/[a-z0-9_-]+$/i);
const db = new Client({
  host,
  user: userInfo().username,
  database: "postgres",
});
await db.connect();
const prompt = readFileSync(
  new URL("../../shared/intelligence/v0.1.2/prompt.md", import.meta.url),
  "utf8",
);
try {
  await journeys(
    "connected",
    async ({ page, name, stage, check, inject, base, screen, scan }) => {
      await db.query(
        "begin;update assessment_ai_config set ai_enabled=true;set local role service_role",
      );
      const rpc = async (p) =>
        (await db.query("select assessment_v012($1) data", [p])).rows[0].data;
      let calls = 0, scenario = "", original;
      const intents = [];
      const provider = async () => {
        calls++;
        const output = {
          contractVersion: "0.1.2",
          diagnosis: {
            summary: "Synthetic diagnosis.",
            primaryConstraint: "none_identified",
            constraintEvidenceRefs: [],
            findings: [],
            unknowns: [],
            conflicts: [],
          },
          disposition: "no_immediate_investment",
          solutions: [],
          sequence: null,
          restraintRationale: "No material opportunity.",
        };
        return Response.json({
          status: "completed",
          model: "fixture",
          output: [{
            type: "message",
            status: "completed",
            content: [{
              type: "output_text",
              text: scenario === "invalid" ? "{}" : JSON.stringify(output),
            }],
          }],
        });
      };
      const handler = service({ rpc, provider, prompt });
      inject(async (req) => {
        const body = req.postDataJSON();
        intents.push(body.intent);
        if (body.intent === "submit") original = body;
        else {check(
            "recover same immutable request",
            JSON.stringify({ ...body, intent: "submit" }) ===
              JSON.stringify(original),
          );}
        const res = await handler(
          new Request("http://127.0.0.1/", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }),
        );
        const json = await res.json();
        check(
          scenario + " " + body.intent + " terminal RPC",
          res.status === 200,
        );
        if (scenario === "recover" && body.intent === "submit") {
          return {
            status: 503,
            json: {
              contractVersion: "0.1.2",
              error: { code: "SERVICE_UNAVAILABLE" },
            },
          };
        }
        if (scenario === "mismatch") json.snapshotDigest = "0".repeat(64);
        return { status: res.status, json };
      });
      const click = async (name) =>
        page.getByRole("button", { name, exact: true }).click();
      const next = () => click("Continue");
      const visible = async (text) => page.getByText(text).first().waitFor();
      stage("connected sample");
      await page.goto(base + "/assessment/");
      await click("Try with fictional sample data");
      for (let i = 0; i < 4; i++) await next();
      await click("See my results");
      await visible(/Fictional sample/);
      check("sample isolated", intents.length === 0);
      await click("Start a real assessment");
      for (scenario of ["decline", "recover", "mismatch", "invalid"]) {
        stage(scenario);
        if (scenario !== "decline") await page.goto(base + "/assessment/");
        await completeForm(page);
        const disclosure = await page.locator(".ba-disclosure").innerText();
        check(
          scenario + " disclosure",
          ["90 days", "24 hours", "OpenAI", "Privacy Policy"].every((x) =>
            disclosure.includes(x)
          ),
        );
        await click(
          scenario === "decline"
            ? "View results without submitting"
            : "See my results",
        );
        await visible(/1,920 hrs/);
        if (scenario === "decline") {
          check("declined submission isolated", intents.length === 0);
          continue;
        }
        if (scenario === "recover") {
          await visible(/storage could not be confirmed/);
          check("ambiguous save", calls === 1);
          await click("Check existing request status");
          await visible("Synthetic diagnosis.");
          check(
            "recovered snapshot without re-generation",
            calls === 1 && intents.join() === "submit,recover",
          );
          await screen("recovered");
          await scan("recovered");
          stage("optional summary");
          await page.getByLabel("Prepare an optional consultation summary")
            .check();
          const summary = await page.getByLabel(
            "Review or edit what you want to share",
          ).inputValue();
          check(
            "no context or model prose in summary",
            !summary.includes("Synthetic"),
          );
        } else {
          await visible(/Personalized output could not be validated/);
          await visible(/Industry-based solution concepts/);
          check(
            scenario + " deterministic fallback",
            !(await page.locator("body").innerText()).includes(
              "Synthetic diagnosis.",
            ),
          );
        }
      }
      check(
        "exact transmission sequence",
        intents.join() === "submit,recover,submit,submit" && calls === 3,
      );
      await db.query("rollback");
    },
  );
} finally {
  await db.end();
}
