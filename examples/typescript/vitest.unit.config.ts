import { defineConfig } from "vitest/config";

// Unit level: domain models through their public functions, no I/O.
export default defineConfig({
  test: {
    include: ["test/unit/**/*.test.ts"],
    passWithNoTests: false,
  },
});
