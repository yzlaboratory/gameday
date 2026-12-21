import { defineConfig, devices } from "@playwright/test";


const E2E_BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:4322";

export default defineConfig({
  testDir: "./frontend/e2e",
  testMatch: /.*\.spec\.ts/,
  fullyParallel: false,
  retries: 0,
  workers: 1,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  use: {
    baseURL: E2E_BASE_URL,
    timezoneId: "Europe/Berlin",
    locale: "de-DE",
    trace: "off",
    screenshot: "off",
    video: "off",
  },
  reporter: [
    ["list"],
    [
      "monocart-reporter",
      {
        name: "Clubsoft Playwright report",
        outputFile: "./coverage/playwright-report/index.html",
        coverage: {
          name: "Clubsoft Playwright coverage (raw)",
          outputDir: "./coverage/raw/playwright",
          reports: [["raw"]],
          entryFilter: (entry: { url?: string }) => {
            if (!entry.url) return false;
            return (
              entry.url.startsWith(E2E_BASE_URL) ||
              entry.url.startsWith("http://localhost:")
            );
          },
          sourceFilter: (sourcePath: string) => {
            if (!sourcePath) return false;
            if (sourcePath.includes("/node_modules/")) return false;
            return /\b(src|server|scripts)\b/.test(sourcePath);
          },
        },
      },
    ],
  ],
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
