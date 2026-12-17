import { expect, test } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { Report } from "../src/types.ts";

const reportPath = path.resolve("fixture-project/lup-report/index.html");
const reportUrl = pathToFileURL(reportPath).href;

const REPORT_JSON = /(?<=<script type="application\/json" id="report">).*?(?=<\/script>)/s;

function readReport() {
  const html = readFileSync(reportPath, "utf8");
  const json = REPORT_JSON.exec(html)?.[0];
  if (!json) throw new Error(`No report found in ${reportPath}`);
  const report: Report = JSON.parse(json);
  return { html, report };
}

test("renders failing screenshots", async ({ page }) => {
  await page.goto(reportUrl);
  await expect(page).toHaveScreenshot("report.webp");
});

test("renders a single screenshot", async ({ page }) => {
  await page.goto(`${reportUrl}#/0/diff`);
  await expect(page).toHaveScreenshot("screenshot.webp");
});

test("renders a new screenshot", async ({ page }) => {
  await page.goto(`${reportUrl}#/1/actual`);
  await expect(page).toHaveScreenshot("new-screenshot.webp");
});

test("renders the loupe", async ({ page }) => {
  await page.goto(`${reportUrl}#/0/actual`);
  await page.getByRole("button", { name: "Loupe", exact: true }).click();
  await page.getByRole("img", { name: "circle.webp actual" }).hover({ position: { x: 60, y: 60 } });
  await expect(page).toHaveScreenshot("loupe.webp");
});

test("renders the empty state", async ({ page }, testInfo) => {
  const { html, report } = readReport();
  const reportWithAllScreenshotsPassing: Report = {
    ...report,
    tests: report.tests.filter(({ attempts }) => attempts.at(-1)?.comparisons.length === 0),
  };
  const htmlPath = testInfo.outputPath("index.html");
  writeFileSync(
    htmlPath,
    html.replace(REPORT_JSON, () => JSON.stringify(reportWithAllScreenshotsPassing)),
  );
  await page.goto(pathToFileURL(htmlPath).href);
  await expect(page).toHaveScreenshot("empty.webp");
});
