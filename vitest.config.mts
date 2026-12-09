import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Lets tests import "@/lib/..." the same way app code does (reads tsconfig.json "paths").
    tsconfigPaths: true,
  },
  test: {
    // Unit tests cover plain TypeScript in src/lib, so no browser DOM is needed.
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
  },
});
