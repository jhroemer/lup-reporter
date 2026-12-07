import { useEffect, useState } from "preact/hooks";
import type { Report } from "../types.ts";
import styles from "./App.module.css";
import { OverviewPage } from "./OverviewPage.tsx";
import { getReportScreenshotAssertionCount, getReportScreenshots } from "./screenshot.ts";
import { ScreenshotPage } from "./ScreenshotPage.tsx";
import { parseScreenshotUrl } from "./screenshotUrl.ts";
import { Sidebar } from "./Sidebar.tsx";

export function App({ report }: { report: Report }) {
  const screenshots = getReportScreenshots(report);
  const [hash, setHash] = useState(location.hash);

  useEffect(() => {
    const onHashChange = () => setHash(location.hash);
    addEventListener("hashchange", onHashChange);
    return () => removeEventListener("hashchange", onHashChange);
  }, []);

  const { index, mode } = parseScreenshotUrl(hash);
  const selected = index === undefined ? undefined : screenshots[index];

  return (
    <div class={styles.app}>
      <Sidebar screenshots={screenshots} selected={selected} mode={mode} />
      <main class={styles.main}>
        {selected ? (
          <ScreenshotPage screenshot={selected} mode={mode} />
        ) : (
          <OverviewPage
            screenshots={screenshots}
            comparedCount={getReportScreenshotAssertionCount(report)}
            mode={mode}
          />
        )}
      </main>
    </div>
  );
}
