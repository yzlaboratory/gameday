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
      include: ["src/**", "server/**", "scripts/coverage-*.mjs"],
      exclude: [
        "**/node_modules/**",
        "**/dist/**",
        "**/coverage/**",
        "**/*.test.{ts,tsx,mjs}",
        "**/*.config.{ts,js,mjs}",
        "tests/**",
      ],
    },
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          include: ["tests/unit/**/*.test.ts"],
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
            "@mui/material/Card",
            "@mui/material/IconButton",
            "@mui/material/Skeleton",
            "slug",
          ],
        },
        test: {
          name: "browser",
          include: ["src/**/*.test.{ts,tsx}"],
          setupFiles: ["tests/setup-dom.ts"],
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
