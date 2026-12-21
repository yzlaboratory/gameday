import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";

export default defineConfig({
  plugins: [react()],
  test: {
    coverage: {
      enabled: false,
      provider: "custom",
      customProviderModule: "vitest-monocart-coverage",
      include: ["frontend/src/**", "backend/server/**", "scripts/coverage-*.mjs"],
      exclude: [
        "**/node_modules/**",
        "**/dist/**",
        "**/coverage/**",
        "**/*.test.{ts,tsx,mjs}",
        "**/*.config.{ts,js,mjs}",
        "**/dist-server/**",
        "frontend/tests/**",
        "backend/tests/**",
        "scripts/tests/**",
      ],
    },
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          include: [
            "backend/tests/**/*.test.ts",
            "frontend/tests/**/*.test.ts",
            "scripts/tests/**/*.test.ts",
          ],
          environment: "node",
        },
      },
      {
        extends: true,
        optimizeDeps: {
          include: [
            "react",
            "react-dom",
            "react-dom/client",
            "react/jsx-dev-runtime",
            "react/jsx-runtime",
            "react-router-dom",
            "@testing-library/react",
            "@testing-library/jest-dom/vitest",
            "@dnd-kit/core",
            "@dnd-kit/sortable",
            "@dnd-kit/utilities",
            "slug",
          ],
        },
        test: {
          name: "browser",
          include: ["frontend/src/**/*.test.{ts,tsx}"],
          setupFiles: ["frontend/tests/setup-dom.ts"],
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
});
