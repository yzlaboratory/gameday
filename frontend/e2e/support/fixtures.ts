
import { test as base, expect } from "@playwright/test";
import { addCoverageReport } from "monocart-reporter";

const test = base.extend<{ autoCoverage: undefined }>({
  autoCoverage: [
    async ({ page, browserName }, use) => {
      const isChromium = browserName === "chromium";
      if (isChromium) {
        await Promise.all([
          page.coverage.startJSCoverage({ resetOnNavigation: false }),
          page.coverage.startCSSCoverage({ resetOnNavigation: false }),
        ]);
      }

      await use(undefined);

      if (isChromium) {
        const [jsCoverage] = await Promise.all([
          page.coverage.stopJSCoverage(),
          page.coverage.stopCSSCoverage(),
        ]);
        if (jsCoverage.length > 0) {
          await addCoverageReport(jsCoverage, test.info());
        }
      }
    },
    { scope: "test", auto: true },
  ],
});

export { test, expect };
