import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

function preloadCriticalFonts(): Plugin {
  return {
    name: "preload-critical-fonts",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        const links = Object.values(ctx.bundle ?? {})
          .filter(
            (entry) =>
              entry.type === "asset" &&
              /^assets\/Geist(?:Mono)?-latin-[^-/]+\.woff2$/.test(entry.fileName),
          )
          .map(
            (entry) =>
              `    <link rel="preload" href="/${entry.fileName}" as="font" type="font/woff2" crossorigin />`,
          );
        return links.length === 0
          ? html
          : html.replace("</head>", `${links.join("\n")}\n  </head>`);
      },
    },
  };
}

export default defineConfig({
  root: "frontend",
  plugins: [react(), tailwindcss(), preloadCriticalFonts()],
  build: {
    outDir: "../dist",
    emptyOutDir: true,
  },
  server: {
    port: 4321,
    proxy: {
      "/api": "http://localhost:4322",
      "/media": "http://localhost:4322",
    },
  },
  preview: { port: 4321 },
});
