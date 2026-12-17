import { expect, test } from "@playwright/test";

const isBaselineRun = process.env.FIXTURE_RUN === "baseline";
const htmlUrl = new URL("../index.html", import.meta.url).href;

// Covers the mismatch case
test("circle", async ({ page }) => {
  await page.goto(`${htmlUrl}#circle`);
  // Change the circle, to force a diff against the baseline
  if (!isBaselineRun) {
    await page.locator("circle").evaluate((circle) => circle.setAttribute("fill", "#c2410c"));
  }
  await expect(page).toHaveScreenshot("circle.webp");

  // take screenshots in both light and dark mode
  // one screenshot per feature
});

// Covers the new case
test("square", async ({ page }) => {
  test.skip(isBaselineRun, "Gets no baseline, so the compare run reports it as new");
  await page.goto(`${htmlUrl}#square`);
  await expect(page).toHaveScreenshot("square.png");
});

// Covers the unchanged case
test("triangle", async ({ page }) => {
  await page.goto(`${htmlUrl}#triangle`);
  await expect(page).toHaveScreenshot("triangle.webp");
});
