import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import styles from "./ScreenshotImage.module.css";

const ZOOMS = [2, 4, 8, 16];
const INITIAL_ZOOM = 4;
const GRID_MIN_ZOOM = 8;
const LOUPE_SIZES = [120, 160, 200, 240, 280, 320, 360, 400];
const INITIAL_LOUPE_SIZE = 200;
const SCROLL_PER_STEP = 50;

function stepThrough(values: number[], current: number, step: number) {
  return values[values.indexOf(current) + step] ?? current;
}

export function ScreenshotImage({ src, alt }: { src: string; alt: string }) {
  const [loupeActive, setLoupeActive] = useState(false);
  const [zoom, setZoom] = useState(INITIAL_ZOOM);
  const [loupeSize, setLoupeSize] = useState(INITIAL_LOUPE_SIZE);
  const imageRef = useRef<HTMLImageElement>(null);
  const loupeRef = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ x: number; y: number } | undefined>(undefined);
  const scrolled = useRef(0);

  function toggleLoupe() {
    setLoupeActive((active) => !active);
  }

  function stepZoom(step: number) {
    setZoom((current) => stepThrough(ZOOMS, current, step));
  }

  function cycleZoom() {
    setZoom((current) => ZOOMS[(ZOOMS.indexOf(current) + 1) % ZOOMS.length] ?? current);
  }

  function stepLoupeSize(step: number) {
    setLoupeSize((current) => stepThrough(LOUPE_SIZES, current, step));
  }

  function imagePixelAtPointer(margin = 0) {
    const image = imageRef.current;
    const point = pointer.current;
    if (!image || !point) return undefined;
    const rect = image.getBoundingClientRect();
    // object-fit: contain letterboxes the screenshot inside the <img> box.
    const scale = Math.min(rect.width / image.naturalWidth, rect.height / image.naturalHeight);
    const left = rect.left + (rect.width - image.naturalWidth * scale) / 2;
    const top = rect.top + (rect.height - image.naturalHeight * scale) / 2;
    const x = Math.floor((point.x - left) / scale);
    const y = Math.floor((point.y - top) / scale);
    if (x < -margin || y < -margin) return undefined;
    if (x >= image.naturalWidth + margin || y >= image.naturalHeight + margin) return undefined;
    return { x, y };
  }

  function updateLoupe() {
    const image = imageRef.current;
    if (!image) return;
    const loupe = loupeRef.current;
    const point = pointer.current;
    image.style.cursor = imagePixelAtPointer() ? (loupe ? "none" : "zoom-in") : "";
    if (!loupe) return;
    const pixel = imagePixelAtPointer(loupeSize / 2 / zoom);
    loupe.hidden = !pixel;
    if (!point || !pixel) return;
    loupe.style.setProperty("--pointer-x", `${Math.round(point.x)}px`);
    loupe.style.setProperty("--pointer-y", `${Math.round(point.y)}px`);
    loupe.style.setProperty("--pixel-x", String(pixel.x));
    loupe.style.setProperty("--pixel-y", String(pixel.y));
    loupe.style.setProperty("--image-width", String(image.naturalWidth));
  }

  useLayoutEffect(updateLoupe);

  useEffect(() => {
    const keys: Record<string, () => void> = {
      l: toggleLoupe,
      "+": () => stepZoom(1),
      "=": () => stepZoom(1), // "+" without Shift on US keyboards
      "-": () => stepZoom(-1),
      ".": () => stepLoupeSize(1),
      ",": () => stepLoupeSize(-1),
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      keys[event.key.toLowerCase()]?.();
    };
    addEventListener("keydown", onKeyDown);
    return () => removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div
      class={styles.image}
      style={`--zoom: ${zoom}; --loupe-size: ${loupeSize}px`}
      onClick={() => {
        if (imagePixelAtPointer()) toggleLoupe();
      }}
      onPointerMove={(event) => {
        pointer.current = { x: event.clientX, y: event.clientY };
        updateLoupe();
      }}
      onPointerLeave={() => {
        pointer.current = undefined;
        updateLoupe();
      }}
      onWheel={(event) => {
        if (!loupeActive || !imagePixelAtPointer()) return;
        event.preventDefault();
        scrolled.current -= event.deltaY;
        if (Math.abs(scrolled.current) < SCROLL_PER_STEP) return;
        const step = Math.sign(scrolled.current);
        scrolled.current = 0;
        if (event.ctrlKey || event.metaKey) stepZoom(step);
        else stepLoupeSize(step);
      }}
    >
      <img ref={imageRef} alt={alt} src={src} />
      <div class={styles.controls}>
        <button
          type="button"
          aria-label="Loupe"
          aria-pressed={loupeActive}
          aria-keyshortcuts="L"
          onClick={toggleLoupe}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="7" cy="7" r="4.5" />
            <path d="m10.5 10.5 3.5 3.5" />
          </svg>
          <span class={styles.shortcuts} aria-hidden="true">
            Loupe <kbd>L</kbd>
            <span>Size</span> <kbd>,</kbd>
            <kbd>.</kbd>
          </span>
        </button>
        <button
          type="button"
          aria-label={`Loupe zoom ${zoom}×`}
          aria-keyshortcuts="Plus -"
          onClick={cycleZoom}
        >
          {zoom}×
          <span class={styles.shortcuts} aria-hidden="true">
            Zoom <kbd>+</kbd>
            <kbd>−</kbd>
          </span>
        </button>
      </div>
      {loupeActive && (
        <div
          ref={loupeRef}
          class={styles.loupe}
          data-grid={zoom >= GRID_MIN_ZOOM || undefined}
          aria-hidden="true"
        >
          <img alt="" src={src} />
        </div>
      )}
    </div>
  );
}
