import { defineConfig } from "vitest/config";

// Integration level: each context against a real, ephemeral Postgres.
export default defineConfig({
  test: {
    include: ["test/integration/**/*.test.ts"],
    globalSetup: ["test/integration/postgres.global.ts"],
    passWithNoTests: false,
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
});
