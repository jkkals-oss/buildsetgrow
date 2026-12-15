import { completeForm } from "./form.mjs";
// Derived from BSG-05 shared-execution/browser.mjs. Keep original navigation order.
import { journeys } from "./harness.mjs";
await journeys(
  process.argv.includes("--before") ? "before" : "default",
  async ({ page, base, check, stage, screen, scan, name }) => {
    const text = () => page.locator("body").innerText();
    const button = (name) => page.getByRole("button", { name, exact: true });
    await page.goto(base + "/");
    await page.getByRole("link", { name: "Take the Free Assessment" }).click();
    await page.waitForURL("**/assessment/");
    check("home CTA", true);
    await screen("assessment");
    stage("privacy");
    await page.goto(base + "/privacy");
    check("privacy", /Privacy/i.test(await text()));
    stage("optional context");
    await page.goto(base + "/assessment/");
    await page.locator("select").nth(0).selectOption("Construction & trades");
    await page.locator("select").nth(1).selectOption("10–25");
    await page.getByRole("radio", { name: "Both", exact: true }).check();
    const description = page.locator("#ba-businessDescription");
    await description.focus();
    await page.keyboard.press("Tab");
    check(
      "Tab to challenge",
      await page.evaluate(() =>
        document.activeElement.id === "ba-businessChallenge"
      ),
    );
    await page.keyboard.press("Shift+Tab");
    check(
      "reverse Tab",
      await page.evaluate(() =>
        document.activeElement.id === "ba-businessDescription"
      ),
    );
    for (const key of ["businessDescription", "businessChallenge"]) {
      const id = "ba-" + key, field = page.locator("#" + id);
      await field.fill("Invalid\u0001text");
      await button("Continue").focus();
      await page.keyboard.press("Enter");
      await page.getByRole("alert").waitFor();
      check(
        key + " invalid",
        await field.getAttribute("aria-invalid") === "true",
      );
      check(
        key + " linked error",
        (await field.getAttribute("aria-describedby")).split(" ").includes(
          id + "-error",
        ) && await page.locator("#" + id + "-error").isVisible(),
      );
      check(
        key + " focus",
        await page.evaluate(() => document.activeElement.id) === id,
      );
      check(
        key + " announcement",
        /unsupported/.test(await page.getByRole("alert").innerText()),
      );
      await field.fill("x".repeat(500));
      check(
        key + " corrected",
        await field.getAttribute("aria-invalid") === "false" &&
          await field.inputValue() === "x".repeat(500),
      );
    }
    await button("Continue").press("Enter");
    await page.locator("input[type=number]").first().waitFor();
    check(
      "valid boundary, heading focus",
      await page.evaluate(() => document.activeElement.tagName === "H2"),
    );
    stage("sample");
    await page.goto(base + "/assessment/");
    await button("Try with fictional sample data").click();
    for (let i = 0; i < 4; i++) await button("Continue").click();
    await button("See my results").click();
    await page.getByRole("heading", { name: "Where to focus first." })
      .waitFor();
    check("fictional label", /Fictional sample/.test(await text()));
    check("fallback", /Industry-based solution concepts/.test(await text()));
    await screen("results");
    if (name === "desktop") {
      const target = page.locator(".ba-sidebar p").filter({
        hasText: "03 · Product",
      });
      await target.screenshot({
        path: process.env.EVIDENCE_DIR + "/desktop-sidebar.png",
      });
      const contrast = await target.evaluate((el) => {
        const lum = (s) =>
          s.match(/\d+/g).slice(0, 3).map(Number).map((x) => x / 255).map((c) =>
            c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4
          ).reduce((s, c, i) => s + c * [.2126, .7152, .0722][i], 0);
        const fg = getComputedStyle(el).color;
        let parent = el;
        while (
          getComputedStyle(parent).backgroundColor === "rgba(0, 0, 0, 0)"
        ) parent = parent.parentElement;
        const bg = getComputedStyle(parent).backgroundColor;
        const box = el.getBoundingClientRect();
        const overlap = [...el.parentElement.children].some((s) => {
          const r = s.getBoundingClientRect();
          return s !== el && r.bottom > box.top && r.top < box.bottom;
        });
        return { fg, bg, ratio: (lum(fg) + .05) / (lum(bg) + .05), overlap };
      });
      check(
        "sidebar contrast and overlap",
        contrast.ratio >= 4.5 && !contrast.overlap,
        contrast,
      );
    }
    await scan("sample results");
    stage("consultation");
    await page.getByLabel("Prepare an optional consultation summary").check();
    const summary = await page.getByLabel(
      "Review or edit what you want to share",
    ).inputValue();
    check(
      "optional structured summary",
      summary.includes("Annual repetitive hours"),
    );
    check("free text excluded", !summary.includes("small contractor"));
    await page.getByRole("link", {
      name: "Explore your opportunities with BuildSetGrow",
    }).click();
    await page.waitForURL("**/#contact");
    await page.locator("#contact").waitFor();
    check(
      "contact navigation without handoff",
      page.url() === base + "/#contact" &&
        !(await page.locator("#contact textarea").first().inputValue()),
    );
    stage("return");
    await page.goto(base + "/assessment/");
    await button("Try with fictional sample data").waitFor();
    check("reset after navigation", true);
    if (!process.argv.includes("--before")) {
      stage("default synthetic submission");
      await completeForm(page);
      check(
        "local-only disclosure",
        (await page.locator(".ba-disclosure").innerText()).includes(
          "local-only",
        ),
      );
      await button("See my results").click();
      await page.getByText(/1,920 hrs/).first().waitFor();
      check(
        "default transport inactive",
        (await text()).includes("Assessment not submitted or stored"),
      );
    }
  },
);
