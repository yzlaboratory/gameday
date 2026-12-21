
export default {
  name: "Clubsoft coverage",
  outputDir: "coverage",
  reports: [
    "json-summary",
    [
      "raw",
      {
        outputDir: "raw/vitest",
      },
    ],
    "v8",
  ],
  sourceFilter: (path) => {
    if (path.includes("/node_modules/")) return false;
    if (path.includes("/dist/")) return false;
    if (path.includes("/coverage/")) return false;
    if (/\.test\.(t|j)sx?$/.test(path)) return false;
    return (
      /^(frontend|backend|scripts)\//.test(path) ||
      path.startsWith("./") ||
      !path.startsWith("/")
    );
  },
  cleanCache: true,
};
