import { type ImageMode, parseImageMode } from "../types.ts";

export function screenshotUrl(index: number, mode: ImageMode) {
  return `#/${index}/${mode}`;
}

export function parseScreenshotUrl(hash: string): { index: number | undefined; mode: ImageMode } {
  const [, urlIndex, urlMode] = hash.match(/^#\/(\d+)\/(\w+)$/) ?? [];
  return {
    index: urlIndex === undefined ? undefined : Number(urlIndex),
    mode: parseImageMode(urlMode) ?? "actual",
  };
}
