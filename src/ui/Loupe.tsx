import { useEffect, useState } from "preact/hooks";
import styles from "./Loupe.module.css";

const ZOOMS = [2, 4, 8, 16];
const INITIAL_ZOOM = 4;
const SIZES = [120, 160, 200, 240, 280, 320, 360, 400];
const INITIAL_SIZE = 200;

function stepThrough(values: number[], current: number, step: number) {
  return values[values.indexOf(current) + step] ?? current;
}

export type Loupe = ReturnType<typeof useLoupe>;

export function useLoupe() {
  const [active, setActive] = useState(false);
  const [zoom, setZoom] = useState(INITIAL_ZOOM);
  const [size, setSize] = useState(INITIAL_SIZE);

  function toggle() {
    setActive((current) => !current);
  }

  function close() {
    const escapeClosesPopover = document.querySelector(":popover-open") !== null;
    if (escapeClosesPopover) return;
    setActive(false);
  }

  function stepZoom(step: number) {
    setZoom((current) => stepThrough(ZOOMS, current, step));
  }

  function cycleZoom() {
    setZoom((current) => ZOOMS[(ZOOMS.indexOf(current) + 1) % ZOOMS.length] ?? current);
  }

  function stepSize(step: number) {
    setSize((current) => stepThrough(SIZES, current, step));
  }

  useEffect(() => {
    const keys: Record<string, () => void> = {
      l: toggle,
      escape: close,
      "+": () => stepZoom(1),
      "=": () => stepZoom(1), // "+" without Shift on US keyboards
      "-": () => stepZoom(-1),
      ".": () => stepSize(1),
      ",": () => stepSize(-1),
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      keys[event.key.toLowerCase()]?.();
    };
    addEventListener("keydown", onKeyDown);
    return () => removeEventListener("keydown", onKeyDown);
  }, []);

  return { active, zoom, size, toggle, stepZoom, cycleZoom, stepSize };
}

export function LoupeControls({ loupe }: { loupe: Loupe }) {
  return (
    <div class={styles.controls}>
      <button
        type="button"
        aria-label="Loupe"
        aria-pressed={loupe.active}
        aria-keyshortcuts={loupe.active ? "L Escape" : "L"}
        onClick={loupe.toggle}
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
        class={styles.zoom}
        aria-label={`Loupe zoom ${loupe.zoom}×`}
        aria-keyshortcuts="Plus -"
        onClick={loupe.cycleZoom}
      >
        {loupe.zoom}×
        <span class={styles.shortcuts} aria-hidden="true">
          Zoom <kbd>+</kbd>
          <kbd>−</kbd>
        </span>
      </button>
    </div>
  );
}
