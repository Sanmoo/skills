// Mutation Gate: Stryker with its Vitest runner. scripts/check-mutation.mjs
// passes the files to mutate and applies the thresholds in
// harness/mutation.json to the JSON report, overall and per core context.
//
// The timeouts are fixed values in this file, as the Mutation Gate Contract
// requires. Stryker's timeout for one mutant is
// timeoutFactor * netTime + timeoutMS + the initial run's overhead, where
// netTime is what that run measured for the tests covering the mutant. Any
// factor above zero therefore lets a survivor become a Timeout on a loaded
// machine, and a Timeout counts as detected, so no factor scales that measured
// time: the configured deviation is the fixed timeoutMS.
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
  timeoutFactor: 0,
};
