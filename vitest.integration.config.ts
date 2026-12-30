import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

// Integration tests: they call the real route handlers against a REAL, ISOLATED database
// (TEST_DATABASE_URL). Run them with: npm run test:integration
export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      "server-only": path("./tests/stubs/server-only.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/integration/**/*.test.ts"],
    setupFiles: ["tests/integration/setup.ts"],
    fileParallelism: false, // the test files share one database: run them one after the other
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
