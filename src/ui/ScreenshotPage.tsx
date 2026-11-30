import { Fragment } from "preact";
import { useEffect } from "preact/hooks";
import type { Base64Png, ScreenshotComparison } from "../types.ts";
import { LoupeControls, useLoupe } from "./Loupe.tsx";
import { NewBadge } from "./NewBadge.tsx";
import type { Screenshot } from "./screenshot.ts";
import { ScreenshotImage } from "./ScreenshotImage.tsx";
import styles from "./ScreenshotPage.module.css";
import { type Mode, screenshotUrl } from "./screenshotUrl.ts";

const NO_BASELINE_TOOLTIP_ID = "no-baseline";

function comparisonImages(
  comparison: ScreenshotComparison,
): { mode: Mode; png: Base64Png | undefined }[] {
  switch (comparison.kind) {
    case "mismatch":
      return [
        { mode: "expected", png: comparison.expected },
        { mode: "actual", png: comparison.actual },
        { mode: "diff", png: comparison.diff },
      ];
    case "missing":
      return [
        { mode: "expected", png: undefined },
        { mode: "actual", png: comparison.actual },
        { mode: "diff", png: undefined },
      ];
    case "unstable":
      return [
        { mode: "expected", png: comparison.expected ?? undefined },
        { mode: "previous", png: comparison.previous },
        { mode: "actual", png: comparison.actual },
        { mode: "diff", png: comparison.diff },
      ];
    case "unrecognized":
      return [];
    default:
      return comparison satisfies never;
  }
}

export function ScreenshotPage({
  screenshot: { index, test, comparison },
  mode,
}: {
  screenshot: Screenshot;
  mode: Mode;
}) {
  const path = [
    test.projectName,
    `${test.relativeFile}:${test.line}`,
    ...test.describeTitles,
    test.title,
  ].filter(Boolean);

  const images = comparisonImages(comparison);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const image = images[Number(event.key) - 1];
      if (!image?.png) return;
      event.preventDefault();
      location.replace(screenshotUrl(index, image.mode));
    };
    addEventListener("keydown", onKeyDown);
    return () => removeEventListener("keydown", onKeyDown);
  });

  const loupe = useLoupe();

  const title = (
    <div class={styles.title}>
      <div class={styles.path}>
        {path.map((segment, position) => (
          <Fragment key={position}>
            {segment}
            <span aria-hidden="true">/</span>
          </Fragment>
        ))}
      </div>
      <h1>{comparison.name}</h1>
      {comparison.kind === "missing" && (
        <button
          type="button"
          popovertarget={NO_BASELINE_TOOLTIP_ID}
          aria-describedby={NO_BASELINE_TOOLTIP_ID}
        >
          <NewBadge />
        </button>
      )}
      {comparison.kind === "unstable" && <span>unstable</span>}
    </div>
  );

  if (comparison.kind === "unrecognized") {
    return (
      <>
        <header>{title}</header>
        <p class={styles.unrecognized}>
          Unrecognized attachments: {comparison.attachmentNames.join(", ")}
        </p>
      </>
    );
  }

  const requestedImage = images.find((image) => image.mode === mode);
  const currentMode = requestedImage?.png ? requestedImage.mode : "actual";
  const currentPng = requestedImage?.png ?? comparison.actual;

  return (
    <>
      <header>
        {title}
        <div class={styles.controls}>
          <LoupeControls loupe={loupe} />
          <div class={styles.modes}>
            {images.map((image, position) =>
              image.png ? (
                <a
                  key={image.mode}
                  href={screenshotUrl(index, image.mode)}
                  aria-current={image.mode === currentMode ? "true" : undefined}
                  aria-keyshortcuts={String(position + 1)}
                >
                  {image.mode} <kbd>{position + 1}</kbd>
                </a>
              ) : (
                <button
                  key={image.mode}
                  type="button"
                  aria-disabled="true"
                  popovertarget={NO_BASELINE_TOOLTIP_ID}
                  aria-describedby={NO_BASELINE_TOOLTIP_ID}
                >
                  {image.mode} <kbd>{position + 1}</kbd>
                </button>
              ),
            )}
          </div>
        </div>
        {images.some((image) => !image.png) && (
          <div id={NO_BASELINE_TOOLTIP_ID} class={styles.tooltip} popover="hint" role="tooltip">
            No baseline exists for this screenshot yet.
          </div>
        )}
      </header>
      <ScreenshotImage
        alt={`${comparison.name} ${currentMode}`}
        src={`data:image/png;base64,${currentPng}`}
        loupe={loupe}
      />
    </>
  );
}
