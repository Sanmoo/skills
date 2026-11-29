// The selection policy's rules, on fixed inputs: equivalent changes select the
// same checks over the same scopes.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readJson } from "../../scripts/lib.mjs";
import { select } from "../../scripts/selection.mjs";

const policy = readJson("harness/policy.json");
const files = [
  "src/lending/domain/loan.ts",
  "src/lending/index.ts",
  "src/main.ts",
  "test/unit/lending/loan.test.ts",
  "test/unit/catalog/book.test.ts",
  "features/library_lending.feature",
  "docs/guides/architecture.md",
  "package.json",
];
const graph = {
  imports: new Map([
    ["src/lending/index.ts", ["src/lending/domain/loan.ts"]],
    ["src/main.ts", ["src/lending/index.ts"]],
    ["test/unit/lending/loan.test.ts", ["src/lending/domain/loan.ts"]],
  ]),
  unresolved: [],
};
const change = (...paths) => ({
  base: "main",
  established: true,
  comparison: "abc",
  files: paths.map((p) =>
    typeof p === "string"
      ? { path: p, repoPath: `examples/typescript/${p}`, outside: false, deleted: false }
      : p,
  ),
});
const plan = (c, extra = {}) =>
  select({ mode: "change", change: c, graph, policy, files, version: "test", ...extra });
const check = (p, id) => p.checks.find((c) => c.id === id);

test("a change selects its dependents without widening", () => {
  const p = plan(change("src/lending/domain/loan.ts"));
  assert.deepEqual(p.widened, []);
  assert.deepEqual(check(p, "unit-tests").scope, ["test/unit/lending/loan.test.ts"]);
  assert.equal(check(p, "e2e-tests").status, "selected");
  assert.deepEqual(check(p, "mutation").scope, ["src/lending/domain/loan.ts"]);
  assert.ok(p.affected.includes("src/main.ts"));
});

test("a check with no affected input is not applicable", () => {
  const p = plan(change("docs/guides/architecture.md"));
  assert.equal(check(p, "unit-tests").status, "not-applicable");
  assert.equal(check(p, "mutation").status, "not-applicable");
  assert.equal(check(p, "guide-pointers").status, "selected");
});

test("shared configuration widens to every check over its whole input", () => {
  const p = plan(change("package.json"));
  assert.match(p.widened.join(), /shared configuration changed: package.json/);
  assert.deepEqual(check(p, "unit-tests").scope, [
    "test/unit/catalog/book.test.ts",
    "test/unit/lending/loan.test.ts",
  ]);
  assert.equal(check(p, "integration-tests").status, "selected");
});

test("widening keeps Mutation's changed set and the periodic check periodic", () => {
  const p = plan(change("package.json", "src/lending/domain/loan.ts"));
  assert.deepEqual(check(p, "mutation").scope, ["src/lending/domain/loan.ts"]);
  assert.equal(check(p, "mutation-integral").status, "periodic");
});

test("missing impact information widens the selection", () => {
  const outside = { repoPath: "README.md", outside: true, deleted: false };
  assert.match(plan(change(outside)).widened.join(), /outside the project/);
  const ci = { repoPath: ".github/workflows/check.yml", outside: true, deleted: false };
  assert.match(plan(change(ci)).widened.join(), /shared configuration outside the project/);
  const unresolved = select({
    mode: "change",
    change: change("src/main.ts"),
    graph: { ...graph, unresolved: ["src/main.ts imports ./gone.js"] },
    policy,
    files,
    version: "test",
  });
  assert.match(unresolved.widened.join(), /cannot place/);
  const unknown = plan({ base: "main", established: false, reason: "no base", files: [] });
  assert.match(unknown.widened.join(), /cannot be established/);
  assert.match(check(unknown, "mutation").scope, /whole codebase/);
});

test("a deleted file affects its dependents but is never handed to a check", () => {
  const p = plan(
    change({ path: "src/lending/domain/gone.ts", repoPath: "x", outside: false, deleted: true }),
  );
  for (const c of p.checks) {
    if (Array.isArray(c.scope)) assert.ok(!c.scope.includes("src/lending/domain/gone.ts"), c.id);
  }
  assert.equal(check(p, "e2e-tests").status, "selected");
});

test("required validation beyond the budget is inconclusive", () => {
  const p = select({
    mode: "change",
    change: change("src/lending/domain/loan.ts"),
    graph,
    policy: { ...policy, budgetSeconds: 1 },
    files,
    version: "test",
  });
  assert.ok(p.inconclusive);
  assert.match(p.inconclusive.decision, /budget/);
});

test("a periodic failure covers only the changes in its scope", () => {
  const integralStatus = {
    finishedAt: "t",
    results: { "mutation-integral": { status: "failed" } },
  };
  const inScope = plan(change("src/lending/domain/loan.ts"), { integralStatus });
  assert.equal(check(inScope, "mutation-integral").blocks, true);
  const independent = plan(change("docs/guides/architecture.md"), { integralStatus });
  assert.equal(check(independent, "mutation-integral").blocks, false);
  assert.equal(check(independent, "mutation-integral").lastResult, "failed");
  assert.equal(check(plan(change("src/main.ts")), "mutation-integral").lastResult, "not recorded");
});

test("integral validation runs every check, the periodic one included", () => {
  const p = select({ mode: "integral", policy, files, version: "test" });
  assert.equal(check(p, "mutation-integral").status, "selected");
  assert.ok(p.checks.filter((c) => c.id !== "mutation").every((c) => c.status === "selected"));
});

test("the fast mode runs only fast Gates", () => {
  const p = select({ mode: "fast", policy, files, version: "test" });
  assert.ok(p.checks.length > 0);
  assert.ok(p.checks.every((c) => c.tier === "fast"));
});
