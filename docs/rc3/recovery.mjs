import { createServer, preview } from "vite";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { completeForm } from "../bsg-06/form.mjs";
import { mkdir, readFile } from "node:fs/promises";
const out = process.argv[2];
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
async function check(mode) {
  const options = { host: "127.0.0.1", port: 4189, strictPort: true };
  const dev = mode !== "build";
  const server = dev
    ? await createServer({ server: options, logLevel: "error" })
    : await preview({ preview: options });
  if (dev) await server.listen();
  const origin = "http://127.0.0.1:4189";
  try {
    for (const width of [1440, 390]) {
      const page = await browser.newPage({
        viewport: { width, height: width === 390 ? 844 : 960 },
        serviceWorkers: "block",
      });
      page.setDefaultTimeout(9000);
      const failures = [];
      page.on("pageerror", (e) => failures.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") failures.push(m.text());
      });
      page.on("response", (r) => {
        if (r.status() >= 400) failures.push([r.url(), r.status()]);
      });
      page.on("requestfailed", (r) => failures.push([r.url(), r.failure()]));
      await page.route("**/*", (route) => {
        const req = route.request();
        if (
          new URL(req.url()).origin !== origin ||
          req.method() !== "GET" ||
          ["fetch", "xhr"].includes(req.resourceType())
        ) {
          failures.push("blocked " + req.url());
          return route.abort();
        }
        return route.continue();
      });
      const shot = async (name) => {
        await page.waitForTimeout(350);
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        if (mode === "dev")
          await page.screenshot({
            path: out + "/" + name + "-" + width + ".png",
          });
      };
      try {
        await page.goto(origin + "/");
        await page.locator("#root h1").first().waitFor();
        await shot("home");
        await page.goto(origin + "/assessment");
        await page
          .locator("#ba-annualRevenueUsdBand")
          .selectOption("1m_under_5m");
        await page
          .locator("#ba-revenueTrajectory12m")
          .selectOption("declining");
        await shot("assessment");
        await completeForm(page);
        await page
          .getByRole("button", { name: "See my results", exact: true })
          .click();
        await page
          .getByText("Industry-based solution concepts", { exact: false })
          .first()
          .waitFor();
        assert.deepEqual(
          (await page.locator(".ba-metric strong").allTextContents()).slice(
            0,
            2,
          ),
          ["1,920 hrs", "$67,200"],
        );
        await shot("report");
        const [download] = await Promise.all([
          page.waitForEvent("download"),
          page.getByRole("button", { name: "Download assessment PDF" }).click(),
        ]);
        const pdf = await readFile(await download.path());
        assert.equal(pdf.subarray(0, 8).toString(), "%PDF-1.4");
        assert.deepEqual(failures, []);
        console.log(
          mode,
          width,
          "home, assessment, commercial inputs, metrics, PDF passed",
          pdf.length,
          "bytes",
        );
      } finally {
        if (failures.length) console.error(failures.slice(0, 6));
        await page.close();
      }
    }
  } finally {
    await server.close();
  }
}
try {
  await check("dev");
  await check("build");
} finally {
  await browser.close();
}
