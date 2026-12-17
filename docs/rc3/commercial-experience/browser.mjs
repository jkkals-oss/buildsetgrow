import { fixture as assessment, reply } from "../final/fixture.mjs";
import { chromium } from "playwright-core";
import { build, preview } from "vite";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync } from "node:fs";
import { join } from "node:path";

const omission = process.argv[3] === "omission" || process.argv[3] === "whitespace" || process.argv[3] === "challenge-only";
const local = process.argv[3] === "local";
const out = process.argv[2],
  a = {...assessment.answers,industry:"Automotive & repair",growthBarrier:"1",revenueTrajectory12m:"growing_significantly",product:"2",customerData:"2",customerExperience:"2",revenueChannels:"2",businessDescription:omission?(process.argv[3]==="whitespace"?"   ":""):"We manufacture custom race cars for professional racing teams and private collectors.",businessChallenge:process.argv[3]==="challenge-only"?"Improve scheduling":""};
const config = {
  logLevel: "error",
  build: { outDir: mkdtempSync("/tmp/bsg-fixture-") },
  define: {
    "import.meta.env.VITE_ASSESSMENT_TRANSPORT": local
      ? "undefined"
      : '"fixture"',
    "import.meta.env.VITE_ASSESSMENT_DISABLED": "undefined",
    "import.meta.env.VITE_ASSESSMENT_ENDPOINT": "undefined",
  },
};
await build(config);
const server = await preview({
  ...config,
  preview: { host: "127.0.0.1", port: 4174, strictPort: true },
});
const origin = "http://127.0.0.1:4174";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
try {
  for (const width of [1400, 390, 1024]) {
    const page = await browser.newPage({
      viewport: { width, height: 950 },
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    page.setDefaultTimeout(6000);
    let release,
      calls = 0;
    const hold = new Promise((r) => (release = r));
    const errors=[];page.on("pageerror", e=>errors.push(e.message));
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname !== "/__fixtures/assessment") return route.continue();
      calls++;
      const json = await reply(route.request().postDataJSON(), width === 1024);
      await hold;
      return route.fulfill({ json });
    });
    await page.goto(origin + "/assessment");
    const description=page.locator("#ba-businessDescription");
    assert.equal(await description.getAttribute("placeholder"),"We manufacture custom race cars for professional racing teams and private collectors.");
    assert.equal(await description.getAttribute("required"),null);
    assert.equal(await page.locator("#ba-businessChallenge").getAttribute("required"),null);
    assert.ok((await page.locator("#ba-businessDescription-help").innerText()).includes("needed for personalized AI recommendations"));
    assert.ok(await page.getByLabel("What does your business do, and who are your customers? (Optional)",{exact:false}).count());
    const button = (name) => page.getByRole("button", { name, exact: true });
    const next = () => button("Continue").click();
    for (const [i, k] of [
      "industry",
      "size",
      "annualRevenueUsdBand",
      "revenueTrajectory12m",
    ].entries())
      await page.locator("select").nth(i).selectOption(a[k]);
    for (const k of ["businessDescription", "businessChallenge"])
      await page.locator("#ba-" + k).fill(a[k]);
    await page.getByRole("radio", { name: a.priority, exact: true }).check();
    await next();
    const select = page.locator("#ba-hours");
    assert.equal(await select.inputValue(), "");
    assert.deepEqual(await select.locator("option").allTextContents(), [
      "Select a range",
      "None — 0 hours",
      "1–10 hours",
      "11–20 hours",
      "21–30 hours",
      "31–40 hours",
    ]);
    for (const value of ["none", "h1_10", "h11_20", "h21_30", "h31_40"])
      await select.selectOption(value);
    await page.locator("select").nth(1).selectOption("hourly");
    for (const [i, k] of ["people", "rate", "weeks"].entries())
      await page.locator("input[type=number]").nth(i).fill(a[k]);
    await page.screenshot({ path: join(out, "Hours-" + width + ".png") });
    await next();
    for (let i = 2; i <= 5; i++) {
      for (const f of await page.locator("form fieldset").all()) {
        const r = f.getByRole("radio");
        await r.nth(Number(a[await r.first().getAttribute("name")])).check();
      }
      if (i < 5) await next();
    }
    const download = async (name) => {
      const [file] = await Promise.all([
        page.waitForEvent("download"),
        button("Download assessment PDF").click(),
      ]);
      await file.saveAs(join(out, name + ".pdf"));
      const bytes=readFileSync(join(out,name+".pdf"));assert.equal(bytes.subarray(0,8).toString(),"%PDF-1.4");
      if(omission){const t=bytes.toString("ascii");assert.match(t,/Reported commercial observations/);assert.match(t,/Areas worth investigating/);assert.match(t,/\$257,920/);assert.match(t,/\$332,800/);assert.match(t,/did not provide a business description/);}
    };
    const shot = async (name, loc) => {
      await loc.evaluate((el) =>
        window.scrollTo({
          top: el.getBoundingClientRect().top + window.scrollY - 75,
          behavior: "instant",
        }),
      );
      await page.waitForTimeout(250);
      await page.screenshot({ path: join(out, name + "-" + width + ".png") });
    };
    await button("See my results").click();
    const top = page.locator('[aria-label="Assessment results"]');
    if (local || omission) {
      await page.getByRole("heading",{name:/Reported commercial observations/}).waitFor();
      await page.getByRole("heading",{name:/Areas worth investigating/}).waitFor();
      if(omission)await page.getByText(/not requested because you did not provide a business description/).waitFor();
      for(const term of ["6,448–8,320","$257,920.00–$332,800.00"])assert.ok((await top.innerText()).includes(term),term);
      assert.doesNotMatch(await top.innerText(),/Suggested implementation approach|Addresses:|Reported commercial opportunities|Customer and sales intelligence/);
      await page.getByRole("heading",{name:"Capacity and delivery",exact:true}).waitFor();
      await shot("Results", top);
      await download("Assessment-" + width);
      assert.equal(calls, 0);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      assert.deepEqual(errors,[]);await page.close();
      console.log(width, "local-only PDF, no submissions");
      continue;
    }
    await page.getByText(/ready to download/).waitFor();
    for (const term of [
      "6,448–8,320",
      "$257,920.00–$332,800.00",
      "1,612–2,080",
      "$64,480.00–$83,200.00",
    ])
      assert.ok((await top.innerText()).includes(term), term);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await shot("Pending", top);
    if (width === 1400) await download("Immediate");
    assert.equal(calls, 1);
    release();
    if (width === 1024) {
      await page
        .getByText(/Personalized recommendations are unavailable/)
        .waitFor();
      await download("Fallback");
      assert.equal(calls, 1);
      assert.deepEqual(errors,[]);await page.close();
      console.log("Failure retained deterministic download, no retry");
      continue;
    }
    await page.getByText(/personalized recommendations are ready/).waitFor();
    assert.equal(await page.getByRole("heading",{name:/Areas worth investigating/}).count(),0);
    await shot("Assessment", top);
    const details = top.locator("details").first();
    assert.equal(await details.getAttribute("open"), null);
    await details.locator("summary").click();
    await shot("Supporting", details);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.doesNotMatch(
      await top.innerText(),
      /configure_existing|evaluate_first|capacity_recovery/,
    );
    if (width === 1400) await download("Commercial-assessment");
    assert.equal(calls, 1);
    assert.deepEqual(errors,[]);await page.close();
    console.log(width, "pending, upgrade, detail, no overflow, one submission");
  }
} finally {
  await browser.close();
  await server.close();
}
