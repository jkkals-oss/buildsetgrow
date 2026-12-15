export async function completeForm(page) {
  const next = () =>
    page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.locator("select").nth(0).selectOption(
    "Construction & trades",
  );
  await page.locator("select").nth(1).selectOption("10–25");
  await page.locator("#ba-businessChallenge").fill(
    "Synthetic context excluded from handoff",
  );
  await page.getByRole("radio", { name: "Both", exact: true }).check();
  await next();
  await page.locator("select").selectOption("hourly");
  for (const [i, x] of ["8", "5", "35", "48"].entries()) {
    await page.locator("input[type=number]").nth(i).fill(x);
  }
  await next();
  for (let step = 2; step <= 5; step++) {
    const fields = page.locator("form fieldset");
    for (const field of await fields.all()) {
      await field.getByRole("radio").first().check();
    }
    if (step !== 5) await next();
  }
}
