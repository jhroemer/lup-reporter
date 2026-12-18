import { Fragment } from "preact";
import { useEffect } from "preact/hooks";
import type { ImageMode, ImageUrl, ScreenshotComparison } from "../types.ts";
import { LoupeControls, useLoupe } from "./Loupe.tsx";
import { NewBadge } from "./NewBadge.tsx";
import type { Screenshot } from "./screenshot.ts";
import { ScreenshotImage } from "./ScreenshotImage.tsx";
import styles from "./ScreenshotPage.module.css";
import { screenshotUrl } from "./screenshotUrl.ts";

const NO_BASELINE_TOOLTIP_ID = "no-baseline";

function comparisonImages(
  comparison: ScreenshotComparison,
): { mode: ImageMode; url: ImageUrl | undefined }[] {
  switch (comparison.kind) {
    case "mismatch":
      return [
        { mode: "expected", url: comparison.expected },
        { mode: "actual", url: comparison.actual },
        { mode: "diff", url: comparison.diff },
      ];
    case "missing":
      return [
        { mode: "expected", url: undefined },
        { mode: "actual", url: comparison.actual },
        { mode: "diff", url: undefined },
      ];
    case "unstable":
      return [
        { mode: "expected", url: comparison.expected ?? undefined },
        { mode: "previous", url: comparison.previous },
        { mode: "actual", url: comparison.actual },
        { mode: "diff", url: comparison.diff },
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
  mode: ImageMode;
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
      if (!image?.url) return;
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
  const currentMode = requestedImage?.url ? requestedImage.mode : "actual";
  const currentImageUrl = requestedImage?.url ?? comparison.actual;

  return (
    <>
      <header>{title}</header>
      <ScreenshotImage
        alt={`${comparison.name} ${currentMode}`}
        src={currentImageUrl}
        loupe={loupe}
      >
        <div class={styles.modes}>
          {images.map((image, position) =>
            image.url ? (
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
        <LoupeControls loupe={loupe} />
        {images.some((image) => !image.url) && (
          <div id={NO_BASELINE_TOOLTIP_ID} class={styles.tooltip} popover="hint" role="tooltip">
            No baseline exists for this screenshot yet.
          </div>
        )}
      </ScreenshotImage>
    </>
  );
}
