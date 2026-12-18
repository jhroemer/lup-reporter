import type { FullResult, TestCase, TestResult } from "@playwright/test/reporter";

export type ImageUrl = `data:image/${string};base64,${string}`;

const IMAGE_MODES = ["expected", "actual", "diff", "previous"] as const;

export type ImageMode = (typeof IMAGE_MODES)[number];

export function parseImageMode(value: string | undefined): ImageMode | undefined {
  return IMAGE_MODES.find((mode) => mode === value);
}

export type ScreenshotComparison =
  | {
      kind: "mismatch";
      name: string;
      expected: ImageUrl;
      actual: ImageUrl;
      diff: ImageUrl;
    }
  | {
      kind: "missing";
      name: string;
      actual: ImageUrl;
    }
  | {
      kind: "unstable";
      name: string;
      previous: ImageUrl;
      actual: ImageUrl;
      diff: ImageUrl;
      expected: ImageUrl | null;
    }
  | {
      kind: "unrecognized";
      name: string;
      attachmentNames: string[];
    };

export type Attempt = {
  retry: number;
  status: TestResult["status"];
  screenshotAssertionCount: number;
  comparisons: ScreenshotComparison[];
};

export type TestEntry = {
  id: string;
  title: string;
  describeTitles: string[];
  projectName: string;
  relativeFile: string;
  line: number;
  outcome: ReturnType<TestCase["outcome"]>;
  attempts: Attempt[];
};

export type Report = {
  status: FullResult["status"];
  startTime: string;
  durationMs: number;
  tests: TestEntry[];
};
