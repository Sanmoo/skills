// Runs the Gherkin scenarios with the pinned executor against the built
// artifact, and refuses the passes Cucumber would otherwise allow.
//
// Exit 0: every scenario ran and every step passed. Exit 1: a scenario ran and
// a step failed, was undefined, pending or ambiguous. Exit 2: the run did not
// complete - no scenario, a hook such as the artifact's startup failed, or no
// run report.
//
// Usage: node scripts/run-e2e.mjs [cucumber arguments...]
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";

const MESSAGES = "reports/e2e/messages.ndjson";

export function verdict(ndjson, cucumberStatus) {
  const messages = ndjson
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
  const run = messages.find((m) => m.testRunFinished)?.testRunFinished;
  if (run === undefined) return { code: 2, reason: "the run did not finish" };
  const hooks = messages
    .filter((m) => m.testRunHookFinished)
    .map((m) => m.testRunHookFinished.result.status);
  if (hooks.some((status) => status !== "PASSED")) {
    return { code: 2, reason: "a run hook failed, such as the artifact's startup" };
  }
  if (!messages.some((m) => m.testCaseFinished)) return { code: 2, reason: "no scenario ran" };
  const steps = messages
    .filter((m) => m.testStepFinished)
    .map((m) => m.testStepFinished.testStepResult.status);
  const notPassed = [...new Set(steps.filter((status) => status !== "PASSED"))];
  if (notPassed.length > 0)
    return { code: 1, reason: `steps did not pass: ${notPassed.join(", ")}` };
  if (run.success !== true || cucumberStatus !== 0) {
    return { code: 2, reason: "the executor reported failure with every step passed" };
  }
  return { code: 0 };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (!existsSync("dist/main.js")) {
    console.error("E2E: dist/main.js is missing; the Entry Point builds the deliverable first");
    process.exit(2);
  }
  rmSync("reports/e2e", { recursive: true, force: true });
  mkdirSync("reports/e2e", { recursive: true });
  const result = spawnSync("node_modules/.bin/cucumber-js", process.argv.slice(2), {
    stdio: "inherit",
    env: { ...process.env, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ""} --import tsx`.trim() },
  });
  const { code, reason } = existsSync(MESSAGES)
    ? verdict(readFileSync(MESSAGES, "utf8"), result.status)
    : { code: 2, reason: "the executor wrote no run report" };
  if (code !== 0) console.error(`E2E: ${reason}`);
  process.exit(code);
}
