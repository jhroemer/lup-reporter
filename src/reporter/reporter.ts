import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestResult,
  TestStep,
} from "@playwright/test/reporter";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import type { Attempt, ImageUrl, Report, ScreenshotComparison } from "../types.ts";

type Attachment = TestResult["attachments"][number];

type AttachmentGroup = { images: Map<string, ImageUrl>; attachmentNames: string[] };

const COMPARISON_ATTACHMENT_NAME =
  /^(?<base>.+)-(?<role>expected|actual|diff|previous)(?<extension>\.\w+)$/;

const UI_HTML_PATH = resolve(import.meta.dirname, "../ui/index.html");

function isImageContentType(contentType: string): contentType is "image/png" | "image/webp" {
  return contentType === "image/png" || contentType === "image/webp";
}

function parseScreenshotComparisons(attachments: Attachment[]): ScreenshotComparison[] {
  const groups = new Map<string, AttachmentGroup>();
  for (const attachment of attachments) {
    const match = COMPARISON_ATTACHMENT_NAME.exec(attachment.name);
    if (!isImageContentType(attachment.contentType) || !attachment.path || !match?.groups) {
      continue;
    }
    // "login-actual.png" -> base: "login", role: "actual", extension: ".png"
    const { base, role, extension } = match.groups;
    const name = `${base}${extension}`;
    const group = groups.get(name) ?? {
      images: new Map<string, ImageUrl>(),
      attachmentNames: new Array<string>(),
    };
    const base64 = readFileSync(attachment.path).toString("base64");
    group.images.set(role, `data:${attachment.contentType};base64,${base64}`);
    group.attachmentNames.push(attachment.name);
    groups.set(name, group);
  }
  return [...groups].map(([name, group]) => toScreenshotComparison(name, group));
}

function toScreenshotComparison(
  name: string,
  { images, attachmentNames }: AttachmentGroup,
): ScreenshotComparison {
  const expected = images.get("expected");
  const actual = images.get("actual");
  const diff = images.get("diff");
  const previous = images.get("previous");
  if (previous && actual && diff) {
    return { kind: "unstable", name, previous, actual, diff, expected: expected ?? null };
  }
  if (expected && actual && diff) {
    return { kind: "mismatch", name, expected, actual, diff };
  }
  // With the default `updateSnapshots: "missing"`, `expected` is attached too, identical to `actual`.
  if (actual && !diff) {
    return { kind: "missing", name, actual };
  }
  return { kind: "unrecognized", name, attachmentNames };
}

function countScreenshotAssertions(steps: TestStep[]): number {
  return steps.reduce(
    (count, step) =>
      count +
      (step.category === "expect" && step.title.includes("toHaveScreenshot") ? 1 : 0) +
      countScreenshotAssertions(step.steps),
    0,
  );
}

function renderHtml(report: Report): string {
  const uiHtml = readFileSync(UI_HTML_PATH, "utf8");
  const bodyEnd = uiHtml.lastIndexOf("</body>");
  if (bodyEnd === -1) throw new Error(`No </body> found in ${UI_HTML_PATH}`);
  const reportJson = JSON.stringify(report).replaceAll("<", "\\u003c");
  return `${uiHtml.slice(0, bodyEnd)}<script type="application/json" id="report">${reportJson}</script>\n${uiHtml.slice(bodyEnd)}`;
}

function findPackageJsonDir(dir: string): string | undefined {
  if (existsSync(join(dir, "package.json"))) return dir;
  const parent = dirname(dir);
  return parent === dir ? undefined : findPackageJsonDir(parent);
}

function describeTitles(suite: Suite | undefined): string[] {
  if (suite?.type !== "describe") return [];
  const outer = describeTitles(suite.parent);
  return suite.title ? [...outer, suite.title] : outer;
}

class ScreenshotReporter implements Reporter {
  private rootDir = "";
  private outputDir = "";
  private tests = new Map<string, { test: TestCase; attempts: Attempt[] }>();

  onBegin(config: FullConfig, suite: Suite) {
    this.rootDir = config.rootDir;
    const configDir = config.configFile ? dirname(config.configFile) : process.cwd();
    this.outputDir = join(findPackageJsonDir(configDir) ?? process.cwd(), "lup-report");
    for (const test of suite.allTests()) {
      this.tests.set(test.id, { test, attempts: [] });
    }
  }

  onTestEnd(test: TestCase, result: TestResult) {
    this.tests.get(test.id)?.attempts.push({
      retry: result.retry,
      status: result.status,
      screenshotAssertionCount: countScreenshotAssertions(result.steps),
      comparisons: parseScreenshotComparisons(result.attachments),
    });
  }

  printsToStdio() {
    return false;
  }

  onEnd(result: FullResult) {
    const report: Report = {
      status: result.status,
      startTime: result.startTime.toISOString(),
      durationMs: result.duration,
      tests: [...this.tests.values()].map(({ test, attempts }) => ({
        id: test.id,
        title: test.title,
        describeTitles: describeTitles(test.parent),
        projectName: test.parent.project()?.name ?? "",
        relativeFile: relative(this.rootDir, test.location.file),
        line: test.location.line,
        outcome: test.outcome(),
        attempts,
      })),
    };
    // TODO: use output path from config
    mkdirSync(this.outputDir, { recursive: true });
    writeFileSync(join(this.outputDir, "index.html"), renderHtml(report), { encoding: "utf8" });
  }
}

export default ScreenshotReporter;
