import { chromium } from "playwright-core";
import { completeForm } from "../../bsg-06/form.mjs";
import { readFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { join } from "node:path";
import { writeFileSync } from "node:fs";
const dir = mkdtempSync("/tmp/connected-web-");
const origin = "https://buildsetgrow.com";
// Existing synthetic destination from docs/rc2/native.test.mjs. No network.
const endpoint = readFileSync("docs/rc2/native.test.mjs", "utf8").match(
  /https:\/\/[a-z]{20}\.supabase\.co[^"]+/,
)[0];
const pin = join(dir, "pin.json");
writeFileSync(pin, JSON.stringify({ origin, endpoint }));
const compile = (url) =>
  execFileSync(
    process.execPath,
    ["docs/rc3/connected/web.mjs", pin, join(dir, "web")],
    {
      stdio: "pipe",
      env: {
        PATH: process.env.PATH,
        VITE_ASSESSMENT_TRANSPORT: "production",
        VITE_ASSESSMENT_ENDPOINT: url,
        VITE_ASSESSMENT_DISABLED: "false",
      },
    },
  );
assert.throws(() => compile(endpoint + "/"));
compile(endpoint);
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  for (const site of [origin, "https://www.buildsetgrow.com"]) {
    const page = await browser.newPage({ serviceWorkers: "block" });
    page.setDefaultTimeout(6000);
    let calls = 0;
    await page.route("**/*", (r) => {
      const url = new URL(r.request().url());
      if (url.href === endpoint) {
        calls++;
        return r.fulfill({
          status: 503,
          headers: { "Access-Control-Allow-Origin": origin },
          json: { error: { code: "SERVICE_UNAVAILABLE" } },
        });
      }
      if (url.origin !== site) return r.abort();
      return r.fulfill({
        path: join(
          dir,
          "web",
          url.pathname === "/assessment" ? "index.html" : url.pathname,
        ),
      });
    });
    await page.goto(site + "/assessment");
    await completeForm(page);
    await page
      .getByRole("button", {
        name: site === origin ? "Submit and see results" : "See my results",
        exact: true,
      })
      .click();
    await page
      .getByRole("button", { name: "Download assessment PDF" })
      .waitFor();
    if (site === origin)
      await page
        .getByText(/Personalized recommendations are unavailable/)
        .waitFor();
    assert.equal(calls, site === origin ? 1 : 0);
    await page.close();
  }
} finally {
  await browser.close();
}
console.log(
  "Synthetic pin mismatch denied, reviewed origin submitted once, alternate stayed local",
);
