
import { test as base, expect } from "@playwright/test";
import { addCoverageReport } from "monocart-reporter";

const test = base.extend({
  autoCoverage: [
    async ({ page, browserName }, use) => {
      const isChromium = browserName === "chromium";
      if (isChromium) {
        await Promise.all([
          page.coverage.startJSCoverage({ resetOnNavigation: false }),
          page.coverage.startCSSCoverage({ resetOnNavigation: false }),
        ]);
      }

      await use("autoCoverage");

      if (isChromium) {
        const [jsCoverage, cssCoverage] = await Promise.all([
          page.coverage.stopJSCoverage(),
          page.coverage.stopCSSCoverage(),
        ]);
        void cssCoverage;
        const coverageList = [...jsCoverage];
        await addCoverageReport(coverageList, test.info());
      }
    },
    { scope: "test", auto: true },
  ],
});

export { test, expect };
