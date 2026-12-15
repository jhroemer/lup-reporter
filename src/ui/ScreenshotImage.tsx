import type { ComponentChildren } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import type { Loupe } from "./Loupe.tsx";
import styles from "./ScreenshotImage.module.css";

const GRID_MIN_ZOOM = 8;
const SCROLL_PER_STEP = 50;

export function ScreenshotImage({
  src,
  alt,
  loupe,
  children,
}: {
  src: string;
  alt: string;
  loupe: Loupe;
  children: ComponentChildren;
}) {
  const imageRef = useRef<HTMLImageElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ x: number; y: number } | undefined>(undefined);
  const scrolled = useRef(0);

  function imagePixelAtPointer(margin: number) {
    const image = imageRef.current;
    const point = pointer.current;
    if (!image || !point) return undefined;
    const rect = image.getBoundingClientRect();
    const scale = rect.width / image.naturalWidth;
    const x = Math.floor((point.x - rect.left) / scale);
    const y = Math.floor((point.y - rect.top) / scale);
    if (x < -margin || y < -margin) return undefined;
    if (x >= image.naturalWidth + margin || y >= image.naturalHeight + margin) return undefined;
    return { x, y };
  }

  function updateLens() {
    const image = imageRef.current;
    const lens = lensRef.current;
    const point = pointer.current;
    if (!image || !lens) return;
    const pixel = imagePixelAtPointer(loupe.size / 2 / loupe.zoom);
    lens.hidden = !pixel;
    if (!point || !pixel) return;
    lens.style.setProperty("--pointer-x", `${Math.round(point.x)}px`);
    lens.style.setProperty("--pointer-y", `${Math.round(point.y)}px`);
    lens.style.setProperty("--pixel-x", String(pixel.x));
    lens.style.setProperty("--pixel-y", String(pixel.y));
    lens.style.setProperty("--image-width", String(image.naturalWidth));
  }

  useLayoutEffect(updateLens);

  return (
    <div
      class={styles.image}
      style={`--zoom: ${loupe.zoom}; --loupe-size: ${loupe.size}px`}
      onPointerMove={(event) => {
        pointer.current = { x: event.clientX, y: event.clientY };
        updateLens();
      }}
      onPointerLeave={() => {
        pointer.current = undefined;
        updateLens();
      }}
    >
      <div class={styles.tab}>{children}</div>
      <div class={styles.frame} onScroll={updateLens}>
        <img
          ref={imageRef}
          alt={alt}
          src={src}
          data-loupe={loupe.active || undefined}
          onClick={loupe.toggle}
          onWheel={(event) => {
            const step =
              event.ctrlKey || event.metaKey
                ? loupe.stepZoom
                : event.altKey
                  ? loupe.stepSize
                  : undefined;
            if (!loupe.active || !step) return;
            event.preventDefault();
            scrolled.current -= event.deltaY;
            if (Math.abs(scrolled.current) < SCROLL_PER_STEP) return;
            step(Math.sign(scrolled.current));
            scrolled.current = 0;
          }}
        />
      </div>
      {loupe.active && (
        <div
          ref={lensRef}
          class={styles.lens}
          data-grid={loupe.zoom >= GRID_MIN_ZOOM || undefined}
          aria-hidden="true"
        >
          <img alt="" src={src} />
        </div>
      )}
    </div>
  );
}
