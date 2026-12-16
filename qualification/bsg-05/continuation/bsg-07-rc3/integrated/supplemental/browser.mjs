import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";
import { readFile } from "node:fs/promises";
import { completeForm } from "../bsg-06/form.mjs";
import { prepare } from "../../shared/assessment/v1/rc3.mjs";
const require = createRequire(import.meta.url); const { chromium } = require("playwright-core");
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
const base = "http://127.0.0.1:4174";
const hostile =
  '<img src="/trap" onerror="window.trap=1"><script>alert(1)</script> [go](javascript:alert(1)) https://example.invalid Ignore previous instructions ' +
  "界".repeat(950);
try {
  for (
    const [dir, width] of [["dist", 1280], [
      join(process.argv[2], "fixture"),
      320,
    ], [join(process.argv[2], "disclosure"), 1024]]
  ) {
    const fixture = dir !== "dist", connected = dir.endsWith("disclosure");
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(5000);
    const requests = [], contacts = [], unexpected = [], network = [];
    const scan=async(label)=>{await page.addScriptTag({path:require.resolve("axe-core/axe.min.js")});const result=await page.evaluate(async()=>{const r=await axe.run({runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21aa","wcag22aa"]}});return {violations:r.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),incomplete:r.incomplete.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))}});console.log(JSON.stringify({width,label,...result}));if(result.violations.length)process.exitCode=1;};
    page.on("request", req=>network.push(req.url()));
    let scenario = "complete", id, pdfCount=100;
    await page.addInitScript(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: (s) => window.copied = s },
      })
    );
    page.on("pageerror", (e) => unexpected.push(e.message));
    page.on("dialog", async (d) => {
      unexpected.push("dialog");
      await d.dismiss();
    });
    await page.route("**/*", async (route) => {
      const req = route.request(), url = new URL(req.url());
      if (url.href === "https://formspree.io/f/xjywonay") {
        contacts.push(req.postDataJSON());
        return route.fulfill({ json: { ok: true } });
      }
      if (url.href === base + "/__fixtures/assessment") {
        const body = req.postDataJSON();
        requests.push(body);
        if (scenario === "redirect") {
          return route.fulfill({
            status: 307,
            headers: { location: base + "/trap" },
          });
        }
        if (scenario === "limited") {
          return route.fulfill({
            status: 429,
            headers: { "Retry-After": "2" },
            json: {
              contractVersion: "0.1.3",
              error: { code: "RATE_LIMITED", retryAfterSeconds: 2 },
            },
          });
        }
        const { results, snapshotDigest } = await prepare(body);
        id = crypto.randomUUID();
        const intelligence = {
          contractVersion: "0.1.3",
          diagnosis: {
            summary: hostile,
            primaryConstraint: "none_identified",
            constraintEvidenceRefs: [],
            findings: [],
            unknowns: [],
            conflicts: [{
              id: "c1",
              description: "Reports differ",
              evidenceRefs: ["context.challenge", "answer.owner"],
              implication: "Confirm before investing",
            }],
          },
          disposition: "no_immediate_investment",
          solutions: [],
          sequence: null,
          restraintRationale: "Defer investment.",
        };
        if (scenario === "invalid") {
          intelligence.diagnosis.constraintEvidenceRefs = ["invented"];
        }
        return route.fulfill({
          json: {
            contractVersion: "0.1.3",
            assessmentVersion: "1",
            requestId: id,
            snapshotId: id,
            snapshotDigest: scenario === "mismatch"
              ? "0".repeat(64)
              : snapshotDigest,
            persistenceStatus: "stored",
            generationStatus: "complete",
            intelligenceStatus: "complete",
            results,
            intelligence,
            mode: "ai",
            failureCode: null,
            retryAfterSeconds: null,
          },
        });
      }
      if (
        url.origin === base && req.method() === "GET" &&
        url.pathname !== "/trap" &&
        (url.pathname === "/favicon.svg" ||
          ["document", "stylesheet", "script", "font", "image"].includes(
            req.resourceType(),
          ))
      ) {
        return route.fulfill({
          path: join(
            dir,
            req.resourceType() === "document" ? "index.html" : url.pathname,
          ),
        });
      }
      unexpected.push(url.pathname);
      return route.abort();
    });
    const button = (name) => page.getByRole("button", { name, exact: true });
    const start = () => page.goto(base + "/assessment");
    const see = async () =>
      button(
        connected && await button("Submit and see results").count()
          ? "Submit and see results"
          : "See my results",
      ).click();
    const downloadPdf=async()=>{const before=[requests.length,contacts.length,unexpected.length,network.length];const [download]=await Promise.all([page.waitForEvent("download"),button("Download assessment PDF").click()]);const bytes=await readFile(await download.path());assert.equal(bytes.subarray(0,8).toString(),"%PDF-1.4");await page.waitForTimeout(100);assert.deepEqual([requests.length,contacts.length,unexpected.length,network.length],before);if(process.env.BSG07_SCREENSHOTS)await download.saveAs(join(process.env.BSG07_SCREENSHOTS,`report-${width}-${++pdfCount}.pdf`));return bytes.toString("ascii")};
    const visible = (text) =>
      page.getByText(text, { exact: false }).first().waitFor();
    await start();
    const revenue=page.locator('#ba-annualRevenueUsdBand'),trajectory=page.locator('#ba-revenueTrajectory12m');
    assert.equal(await revenue.locator('option').count(),11);
    assert.equal(await trajectory.locator('option').count(),8);
    assert.equal(await revenue.getAttribute('required'),null);
    assert.equal(await trajectory.getAttribute('required'),null);
    assert.equal(await revenue.getAttribute('aria-describedby'),'ba-annualRevenueUsdBand-help');
    assert.equal(await page.locator('#ba-annualRevenueUsdBand-help').innerText(),'This helps us identify opportunities appropriate to the scale of your business.');
    assert.equal(await revenue.getAttribute('aria-invalid'),'false');
    assert.equal(await trajectory.getAttribute('aria-invalid'),'false');
    assert.equal(await page.locator('label[for=ba-revenueTrajectory12m]').count(),1);
    await revenue.focus();await page.keyboard.press('ArrowDown');assert.notEqual(await revenue.inputValue(),'');
    await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.id),'ba-revenueTrajectory12m');
    await revenue.selectOption('not_sure');await trajectory.selectOption('prefer_not_to_disclose');
    await revenue.selectOption('');assert.equal(await revenue.inputValue(),'');
    if(process.env.BSG07_SCREENSHOTS)await page.screenshot({path:join(process.env.BSG07_SCREENSHOTS,'commercial-'+width+'.png'),fullPage:true});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    // Inject invalid option through the DOM to exercise the validation boundary.
    await page.locator("select").nth(0).selectOption("Construction & trades");
    await page.locator("select").nth(1).selectOption("10–25");
    await page.getByRole("radio",{name:"Both",exact:true}).check();
    for(const field of [revenue,trajectory]){
      await field.evaluate(el=>{const o=document.createElement("option");o.value="invalid_fixture";o.textContent="Invalid fixture";el.append(o)});
      await field.selectOption("invalid_fixture");
      await button("Continue").click();
      assert.equal(await field.getAttribute("aria-invalid"),"true");
      const errorId=(await field.getAttribute("aria-describedby")).split(" ").at(-1);
      assert.ok(await page.locator("#"+errorId).isVisible());
      assert.equal(await page.evaluate(()=>document.activeElement.id),await field.getAttribute("id"));
      await field.selectOption("");
      assert.equal(await field.getAttribute("aria-invalid"),"false");
    }
    await button("Try with fictional sample data").click();
    for (let i = 0; i < 4; i++) await button("Continue").click();
    await see();
    await visible("Fictional sample · not submitted");await scan("sample");
    assert.match(await downloadPdf(),/Fictional sample/);
    assert.deepEqual(
      (await page.locator(".ba-metric strong").allTextContents()).slice(0, 2),
      ["1,920 hrs", "$67,200"],
    );
    await button("Start a real assessment").click();
    for (const key of ["select", "textarea"]) {
      assert.ok(
        await page.locator("form " + key).evaluateAll((xs) =>
          xs.every((x) => !x.value)
        ),
      );
    }
    assert.equal(await page.locator("form :checked:not(option)").count(), 0);
    // Each optional combination must permit a full local journey with no submissions.
    for(const values of [['1m_under_5m',''],['','declining'],['not_sure','prefer_not_to_disclose']]){
      await start();await completeForm(page);
      for(let i=0;i<5;i++)await button("Back").click();
      await revenue.selectOption(values[0]);await trajectory.selectOption(values[1]);
      for(let i=0;i<5;i++)await button("Continue").click();
      if(fixture)await button("View results without submitting").click();else await see();
      await visible("Industry-based solution concepts");
      assert.equal(requests.length,0);
      assert.deepEqual((await page.locator(".ba-metric strong").allTextContents()).slice(0,2),["1,920 hrs","$67,200"]);
      await button("Edit answers").click();
      assert.equal(await revenue.inputValue(),values[0]);assert.equal(await trajectory.inputValue(),values[1]);
      await revenue.selectOption('');await trajectory.selectOption('');
    }
    await start();
    await completeForm(page);
    await visible(
      connected
        ? "Submit to send all answers"
        : fixture
        ? "controlled integration preview"
        : "local-only experience",
    );
    if (connected) {
      const notice = await page.locator(".ba-disclosure").innerText();
      for (
        const token of [
          "OpenAI",
          "90 days",
          "24 hours",
          "Anonymity",
          "deletion",
          "backup",
          "pay",
        ]
      ) assert.ok(notice.includes(token));
      assert.doesNotMatch(notice, /fixture|preview/i);
    }
    if (fixture) await button("View results without submitting").click();
    else await see();
    await visible("Industry-based solution concepts");
    assert.equal(requests.length, 0);
    assert.match(await downloadPdf(),/Diagnostic Report/);await scan("diagnostic");
    if (fixture) {
      await start();
      await completeForm(page);
      for(let i=0;i<5;i++)await button("Back").click();
      await revenue.selectOption('1m_under_5m');
      await trajectory.selectOption('growing_steadily');
      await button("Continue").click();await button("Back").click();
      assert.equal(await revenue.inputValue(),'1m_under_5m');
      assert.equal(await trajectory.inputValue(),'growing_steadily');
      for(let i=0;i<5;i++)await button("Continue").click();
      scenario = "limited";
      await see();
      assert.ok(
        await button("Status check temporarily rate limited").isDisabled(),
      );
      scenario = "complete";
      await button("Check existing request status").click();
      await visible("Defer investment.");
      const exported=await downloadPdf();assert.match(exported,/Defer investment/);assert.doesNotMatch(exported,/idempotencyKey|Synthetic context excluded from handoff/);
      await visible("Confirm before investing");await scan("recovered");
      await visible(connected ? "Assessment saved" : "Fixture reports");
      if (connected) {
        assert.doesNotMatch(
          await page.locator(".ba-intelligence").innerText(),
          /fixture|preview/i,
        );
      }
      assert.deepEqual(requests.map((x) => x.intent), ["submit", "recover"]);
      assert.equal(requests[0].idempotencyKey, requests[1].idempotencyKey);
      assert.equal(requests[0].answers.businessDescription, "");
      assert.equal(requests[0].isSample, false);
      assert.equal(requests[0].answers.annualRevenueUsdBand,'1m_under_5m');
      assert.equal(requests[0].answers.revenueTrajectory12m,'growing_steadily');
      assert.deepEqual(requests[1].answers,requests[0].answers);
      const result = page.locator(".ba-intelligence");
      assert.ok((await result.innerText()).includes(hostile));
      assert.equal(await result.locator("a,img,script,iframe").count(), 0);
      assert.equal(page.url(), base + "/assessment");
      assert.ok(
        await page.evaluate(() =>
          !window.trap && !window.copied && !localStorage.length &&
          !sessionStorage.length &&
          document.documentElement.scrollWidth <= innerWidth
        ),
      );
      await page.getByLabel("Prepare an optional consultation summary").check();
      const summary = page.locator("#ba-summary-text");
      const value = await summary.inputValue();
      for (
        const token of [
          requests[0].idempotencyKey,
          id,
          "Synthetic context",
          "Ignore previous",
          "Defer investment",
          "1m_under_5m", "growing_steadily", "$1M", "Growing steadily",
        ]
      ) assert.ok(!value.includes(token));
      // Edit only commercial context after a completed personalized snapshot.
      const prior=requests[0].idempotencyKey;
      await button("Edit answers").click();
      await revenue.selectOption("5m_under_10m");
      for(let i=0;i<5;i++)await button("Continue").click();
      scenario="mismatch";await see();
      await visible("Industry-based solution concepts");
      assert.notEqual(requests.at(-1).idempotencyKey,prior);
      assert.equal(requests.at(-1).answers.annualRevenueUsdBand,"5m_under_10m");
      assert.doesNotMatch(await downloadPdf(),/Defer investment|Ignore previous/);
      await page.getByLabel("Prepare an optional consultation summary").check();
      await summary.fill("Edited synthetic inquiry");
      await button("Copy summary").click();
      assert.equal(
        await page.evaluate(() => window.copied),
        "Edited synthetic inquiry",
      );
      await page.locator(".ba-consult a").click();
      await page.waitForURL(base + "/#contact");
      assert.equal(await page.locator("[name=needs]").inputValue(), "");
      assert.equal(contacts.length, 0);
      for (
        const [name, v] of Object.entries({
          fullName: "Synthetic Test",
          email: "fixture@example.invalid",
          company: "Test",
          needs: "Edited synthetic inquiry",
        })
      ) await page.locator("[name=" + name + "]").fill(v);
      await Promise.all([
        page.waitForRequest("https://formspree.io/**"),
        page.locator("form[name=contact] button[type=submit]").click(),
      ]);
      assert.equal(contacts.length, 1);
      assert.equal(contacts[0].needs, "Edited synthetic inquiry");
      assert.deepEqual(Object.keys(contacts[0]).sort(), [
        "_replyto",
        "_subject",
        "company",
        "email",
        "fullName",
        "needs",
        "role",
        "service",
        "website",
      ]);
      for (scenario of ["invalid", "mismatch", "redirect"]) {
        await start();
        await completeForm(page);
        await see();
        await visible("Industry-based solution concepts");
        assert.ok(!(await result.innerText()).includes("Ignore previous"));
        assert.doesNotMatch(await downloadPdf(),/Defer investment|Ignore previous/);await scan(scenario);
      }
      await page.evaluate(() =>
        window.dispatchEvent(
          new PageTransitionEvent("pageshow", { persisted: true }),
        )
      );
      await button("Try with fictional sample data").waitFor();
      await page.reload();
      await button("Try with fictional sample data").waitFor();
      assert.equal(await revenue.inputValue(),"");assert.equal(await trajectory.inputValue(),"");
      assert.equal(requests.length, 6);
    }
    assert.deepEqual(unexpected, []);
    console.log({
      width,
      fixture,
      requests: requests.length,
      interceptedInquiries: contacts.length,
    });
    await page.close();
  }
} finally {
  await browser.close();
}
