import { defineConfig } from "vitest/config";

// Separate from vite.config.ts so tests do not start the app plugins.
export default defineConfig({
  resolve: { alias: { "@": `${process.cwd()}/src` } },
  test: { include: ["tests/**/*.test.ts"], environment: "node" },
});
