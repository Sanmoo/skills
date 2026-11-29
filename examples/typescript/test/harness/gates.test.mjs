// The Harness's own checkers and records, on fixed inputs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { avoidedTerms, findings, words } from "../../scripts/check-avoided-terms.mjs";
import { commandFinding, linkFinding, pathFinding } from "../../scripts/check-guide-pointers.mjs";
import { declaredScope, scores } from "../../scripts/check-mutation.mjs";
import { readJson } from "../../scripts/lib.mjs";
import { verdict } from "../../scripts/run-e2e.mjs";

test("a declared mutation scope that is empty, missing or ineligible is refused", () => {
  const options = { eligible: /^src\/.+\.ts$/, exists: (f) => f !== "src/gone.ts" };
  assert.match(declaredScope("", options).error, /declares no file/);
  assert.match(declaredScope(" , ", options).error, /declares no file/);
  assert.match(declaredScope("src/gone.ts", options).error, /missing/);
  assert.match(declaredScope("test/a.test.ts", options).error, /ineligible/);
  assert.deepEqual(declaredScope("src/b.ts, src/a.ts", options).files, ["src/a.ts", "src/b.ts"]);
});

test("mutation scores count killed and timed-out mutants as detected, per core context too", () => {
  const report = {
    files: {
      "src/lending/domain/loan.ts": { mutants: [{ status: "Killed" }, { status: "Survived" }] },
      "src/main.ts": {
        mutants: [{ status: "NoCoverage" }, { status: "Timeout" }, { status: "CompileError" }],
      },
    },
  };
  assert.deepEqual(scores(report, ["src/lending/"]), { overall: 50, core: 50, mutants: 4 });
  assert.equal(scores({ files: {} }, ["src/lending/"]).overall, undefined);
});

test("the E2E level refuses every vacuous pass", () => {
  const line = (m) => JSON.stringify(m);
  const finished = line({ testRunFinished: { success: true } });
  const caseDone = line({ testCaseFinished: {} });
  const step = (status) => line({ testStepFinished: { testStepResult: { status } } });
  assert.equal(verdict([caseDone, step("PASSED"), finished].join("\n"), 0).code, 0);
  assert.equal(verdict(finished, 0).code, 2, "no scenario");
  assert.equal(verdict([caseDone, step("UNDEFINED"), finished].join("\n"), 1).code, 1);
  assert.equal(verdict([caseDone, step("PENDING"), finished].join("\n"), 1).code, 1);
  assert.equal(verdict([caseDone, step("FAILED"), finished].join("\n"), 1).code, 1);
  const hook = line({ testRunHookFinished: { result: { status: "FAILED" } } });
  assert.equal(verdict([hook, finished].join("\n"), 1).code, 2, "the artifact did not start");
  assert.equal(verdict(caseDone, 1).code, 2, "the run did not finish");
});

test("identifiers are split on camelCase, snake_case and kebab-case boundaries", () => {
  assert.deepEqual(words("patronName"), ["patron", "name"]);
  assert.deepEqual(words("LATE_FEE"), ["late", "fee"]);
  assert.deepEqual(words("HTTPServer"), ["http", "server"]);
  const terms = avoidedTerms("_Avoid_: patron, due date\n");
  assert.equal(findings("a.ts", "const patronId = 1; const s = 'patron';", terms).length, 1);
  assert.equal(findings("a.ts", "let dueDateOf = 1;", terms).length, 1);
  assert.equal(findings("a.ts", "const patronage = 1; // patron", terms).length, 0);
});

test("a Guide names only the Entry Points, and paths that exist", () => {
  const config = readJson("harness/guide-pointers.json");
  assert.equal(commandFinding("make check MODE=integral", config), undefined);
  assert.match(commandFinding("npx vitest run", config), /not an Entry Point/);
  assert.equal(commandFinding("git push origin main", config), undefined, "operational");
  assert.equal(commandFinding("node_modules/.bin", config), undefined, "a bare path");
  const exists = (p) => ["src", "src/main.ts", "docs/adr/x.md"].includes(p);
  assert.equal(pathFinding("src/main.ts", "AGENTS.md", exists), undefined);
  assert.match(pathFinding("src/gone.ts", "AGENTS.md", exists), /does not exist/);
  assert.equal(pathFinding("@cucumber/cucumber", "AGENTS.md", exists), undefined);
  assert.match(linkFinding("gone.md", "docs/adr/a.md", exists), /does not exist/);
  assert.equal(linkFinding("x.md#top", "docs/adr/a.md", exists), undefined);
  assert.equal(linkFinding("https://example.org", "AGENTS.md", exists), undefined);
});

test("the periodic cadence the policy records is the one the integral schedule runs", () => {
  const policy = readJson("harness/policy.json");
  for (const check of policy.checks.filter((c) => c.cadence === "periodic")) {
    const workflow = readFileSync(`../../${check.periodic.schedule}`, "utf8");
    const crons = [...workflow.matchAll(/cron:\s*"([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(crons, [check.periodic.cron], check.id);
    assert.match(workflow, /make check MODE=integral/);
    assert.ok(check.periodic.protection && check.periodic.residualRisk, check.id);
  }
});
