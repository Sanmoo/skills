// Mutation Gate: Stryker with its Vitest runner. scripts/check-mutation.mjs
// passes the files to mutate and applies the thresholds in
// harness/mutation.json to the JSON report, overall and per core context.
export default {
  testRunner: "vitest",
  vitest: { configFile: "vitest.mutation.config.ts" },
  coverageAnalysis: "perTest",
  checkers: [],
  reporters: ["json", "clear-text", "progress"],
  jsonReporter: { fileName: "reports/mutation/mutation.json" },
  thresholds: { high: 90, low: 80, break: null },
  concurrency: 2,
  tempDirName: ".stryker-tmp",
  cleanTempDir: true,
  timeoutMS: 5000,
};
