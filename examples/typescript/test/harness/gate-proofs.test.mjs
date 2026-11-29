// The proof runner's attribution: a red Entry Point counts as a Gate Proof only
// when it is red because of the Gate under proof.
import assert from "node:assert/strict";
import { test } from "node:test";
import { attribute, proofs } from "../../scripts/gate-proofs.mjs";

const fast = { gate: "Lint", tier: "fast" };
const mutation = { gate: "Mutation", tier: "full", declared: ["src/lending/domain/loan.ts"] };
const report = (mode, ...checks) => ({
  mode,
  outcome: checks.some((c) => c.status !== "passed") ? "failed" : "green",
  checks,
});

test("counts a run red because of the Gate under proof", () => {
  const r = report(
    "fast",
    { gate: "Format", status: "passed" },
    { gate: "Lint", status: "failed" },
  );
  assert.deepEqual(attribute(fast, r), { proved: true, failingGate: "Lint" });
});

test("refuses another Gate's red, several reds, a green run or no report", () => {
  assert.equal(attribute(fast, report("fast", { gate: "Format", status: "failed" })).proved, false);
  const two = report(
    "fast",
    { gate: "Lint", status: "failed" },
    { gate: "Types", status: "failed" },
  );
  assert.match(attribute(fast, two).reason, /several/);
  assert.match(attribute(fast, report("fast", { gate: "Lint", status: "passed" })).reason, /green/);
  assert.match(attribute(fast, undefined).reason, /no report/);
});

test("refuses a crash, an analysis that did not complete", () => {
  assert.match(
    attribute(fast, report("fast", { gate: "Lint", status: "error" })).reason,
    /did not complete/,
  );
});

test("refuses the wrong Entry Point mode", () => {
  assert.match(
    attribute(fast, report("change", { gate: "Lint", status: "failed" })).reason,
    /mode/,
  );
  assert.match(
    attribute(mutation, report("integral", { gate: "Mutation", status: "failed" })).reason,
    /mode/,
  );
});

test("refuses a periodic failure with no failing check", () => {
  const blocked = {
    mode: "change",
    outcome: "failed",
    checks: [{ gate: "Mutation", status: "periodic" }],
  };
  assert.match(attribute(mutation, blocked).reason, /no check failed/);
});

test("requires a declared scope to be analyzed exactly as declared", () => {
  const red = report("change", { gate: "Mutation", status: "failed" });
  assert.match(attribute(mutation, red, undefined).reason, /not recorded/);
  assert.match(
    attribute(mutation, red, { analyzed: ["src/lending/domain/loan.ts"] }).reason,
    /did not reach/,
  );
  const wider = {
    declared: mutation.declared,
    analyzed: ["src/lending/domain/loan.ts", "src/main.ts"],
  };
  assert.match(attribute(mutation, red, wider).reason, /not the declared/);
  const unavailable = { declared: mutation.declared, analyzed: "unavailable" };
  assert.equal(attribute(mutation, red, unavailable).proved, false);
  const exact = { declared: mutation.declared, analyzed: mutation.declared };
  assert.equal(attribute(mutation, red, exact).proved, true);
});

test("defines one proof per Gate in the Gate Floor", () => {
  const floor = [
    "Format",
    "Lint",
    "Types",
    "Unit tests",
    "Integration tests",
    "E2E tests",
    "Mutation",
    "Context boundaries",
    "Dependency rule",
    "Static metrics",
    "Dependency vulnerabilities",
    "Secrets",
    "Avoided terms",
    "Guide pointers",
  ];
  assert.deepEqual(proofs.map((p) => p.gate).sort(), floor.sort());
});
