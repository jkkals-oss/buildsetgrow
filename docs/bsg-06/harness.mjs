import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
const dir = process.env.EVIDENCE_DIR;
mkdirSync(dir, { recursive: true });
export async function journeys(mode, run) {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    headless: true,
  });
  const base = "http://127.0.0.1:" +
    (mode === "connected" ? 4174 : mode === "before" ? 4175 : 4173);
  try {
    for (
      const [name, width, height] of [["desktop", 1440, 900], [
        "mobile",
        390,
        844,
      ]]
    ) {
      const context = await browser.newContext({
        viewport: { width, height },
        reducedMotion: "reduce",
        serviceWorkers: "block",
      });
      const page = await context.newPage();
      page.setDefaultTimeout(6000);
      const file = dir + "/" + name + "-" + mode;
      const report = { name, mode, checks: [], requests: [], violations: [] };
      const save = () =>
        writeFileSync(file + ".json", JSON.stringify(report, null, 2) + "\n");
      let phase = "home", transport, axeXHR = false;
      const session = await context.newCDPSession(page);
      await session.send("Network.enable");
      session.on("Network.requestWillBeSent", ({ type, initiator }) => {
        if (type === "XHR" && phase === "axe") {
          axeXHR = initiator.stack?.callFrames.some((f) =>
            f.url.includes("axe") || f.functionName.includes("Css")
          ) ?? false;
        }
      });
      const check = (label, pass, detail = undefined) => {
        report.checks.push({ label, pass: Boolean(pass), detail });
        save();
        if (!pass) process.exitCode = 1;
      };
      await page.route("**/*", async (route) => {
        const req = route.request(),
          u = new URL(req.url()),
          type = req.resourceType(),
          method = req.method();
        const local = u.origin === base;
        const fixture = local && u.pathname === "/__fixtures/assessment" &&
          method === "POST" && transport;
        const icon = local && u.pathname === "/favicon.svg" && type === "other";
        const asset = icon ||
          ["stylesheet", "image", "font", "script"].includes(type);
        const allowed = local && method === "GET" && !u.search &&
          ((asset &&
            (/^\/(assets|fonts)\//.test(u.pathname) ||
              ["/jas.png", "/favicon.svg"].includes(u.pathname))) ||
            (type === "document" &&
              ["/", "/assessment/", "/privacy"].includes(u.pathname)));
        const font = u.origin === "https://fonts.googleapis.com";
        const component = icon
          ? "favicon"
          : local && u.pathname === "/jas.png"
          ? "Founder.tsx"
          : font
          ? (type === "xhr" && phase === "axe"
            ? "axe CSS inspection of prototype/index.css"
            : "prototype/index.css")
          : u.origin === "https://cdn.magicpatterns.com"
          ? "Founder.tsx"
          : fixture
          ? "assessmentLifecycle"
          : allowed
          ? "site"
          : "unknown";
        const category =
          /analytics|doubleclick|googletagmanager/.test(u.hostname)
            ? "analytics"
            : fixture
            ? "assessment fixture"
            : font || asset
            ? "static resource"
            : type === "document"
            ? "navigation"
            : u.pathname.includes("assessment")
            ? "assessment"
            : u.pathname.includes("contact")
            ? "consultation"
            : "unclassified transmission";
        const event = {
          phase,
          origin: u.origin,
          method,
          type,
          component,
          category,
          outcome: allowed
            ? "local"
            : fixture
            ? "intercepted fixture"
            : "blocked",
        };
        report.requests.push(event);
        if (allowed) return route.continue();
        if (fixture) {
          try {
            return await route.fulfill(await transport(req));
          } catch {
            check("fixture completed", false);
            return route.abort();
          }
        }
        return route.abort();
      });
      const screen = async (suffix) => {
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: file + "-" + suffix + ".png",
          fullPage: true,
        });
      };
      const scan = async (label) => {
        phase = "axe";
        await page.addScriptTag({
          path: require.resolve("axe-core/axe.min.js"),
        });
        const result = await page.evaluate(async () => {
          const { violations, incomplete } = await window.axe.run({
            runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
          });
          return {
            violations: violations.map((v) => v.id),
            incomplete: incomplete.map((v) => ({
              rule: v.id,
              selectors: v.nodes.map((n) => n.target),
            })),
          };
        });
        report.violations.push(...result.violations);
        check(label + " axe", result.violations.length === 0, result);
      };
      try {
        await run({
          name,
          page,
          base,
          check,
          screen,
          scan,
          stage: (x) => phase = x,
          inject: (fn) => {
            assert.equal(mode, "connected");
            transport = fn;
          },
        });
      } catch (e) {
        check("journey completed at " + phase, false, e.name);
        console.error(
          name,
          phase,
          e.name,
          e.stack?.split("\n").filter((l) => l.includes("file:")).slice(-3),
        );
      } finally {
        await context.close();
        const external = report.requests.filter((r) => r.origin !== base);
        check("zero external requests", external.length === 0, external.length);
        check(
          "zero unapproved transmissions",
          !report.requests.some((r) =>
            r.outcome === "blocked" && r.category !== "static resource"
          ),
        );
        check(
          "zero blocked requests",
          !report.requests.some((r) => r.outcome === "blocked"),
        );
        if (external.some((r) => r.type === "xhr")) {
          check("axe initiator trace", axeXHR);
        }
        console.log(
          name,
          mode,
          report.checks.length,
          "checks",
          report.checks.filter((x) => !x.pass),
        );
        save();
      }
    }
  } finally {
    await browser.close();
  }
}
