import { defineConfig } from "vitest/config";

// The mutation run executes both the unit and the integration level, so a
// mutant counts as killed when any test that covers it fails.
export default defineConfig({
  test: {
    include: ["test/unit/**/*.test.ts", "test/integration/**/*.test.ts"],
    globalSetup: ["test/integration/postgres.global.ts"],
    passWithNoTests: false,
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
});
