// The proof runner's attribution: a red Entry Point counts as a Gate Proof only
// when it is red because of the Gate under proof, and only over a green
// baseline of the same Entry Point, mode and declared scope.
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import {
  attribute,
  attributeBaseline,
  holdIntegralRecord,
  proofs,
} from "../../scripts/gate-proofs.mjs";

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

test("refuses another Gate's red, a green run or no report", () => {
  assert.equal(attribute(fast, report("fast", { gate: "Format", status: "failed" })).proved, false);
  assert.match(attribute(fast, report("fast", { gate: "Lint", status: "passed" })).reason, /green/);
  assert.match(attribute(fast, undefined).reason, /no report/);
});

test("refuses the proof when a red check belongs to another Gate", () => {
  const twin = report(
    "fast",
    { gate: "Lint", status: "failed" },
    { gate: "Unit tests", status: "failed" },
  );
  const verdict = attribute(fast, twin);
  assert.equal(verdict.proved, false);
  assert.equal(verdict.failingGate, "Unit tests");
  assert.match(verdict.reason, /Unit tests/);
});

test("counts a Gate red when every red check belongs to it", () => {
  const both = report(
    "change",
    { gate: "Mutation", id: "mutation-integral", status: "failed" },
    { gate: "Mutation", id: "mutation", status: "failed" },
  );
  const exact = { declared: mutation.declared, analyzed: mutation.declared };
  assert.deepEqual(attribute(mutation, both, exact), { proved: true, failingGate: "Mutation" });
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

test("lets the proof go on over a green baseline", () => {
  assert.deepEqual(attributeBaseline(report("fast", { gate: "Format", status: "passed" })), {
    green: true,
  });
});

test("stops the proof over a red baseline and names the Gate that is red", () => {
  const verdict = attributeBaseline(
    report(
      "fast",
      { gate: "Guide pointers", status: "failed" },
      { gate: "Lint", status: "passed" },
    ),
  );
  assert.equal(verdict.green, false);
  assert.equal(verdict.failingGate, "Guide pointers");
  assert.match(verdict.reason, /baseline red/);
});

test("stops the proof over an inconclusive baseline", () => {
  const verdict = attributeBaseline({ mode: "change", outcome: "inconclusive", checks: [] });
  assert.equal(verdict.green, false);
  assert.match(verdict.reason, /inconclusive/);
});

test("stops the proof when the baseline wrote no report", () => {
  const verdict = attributeBaseline(undefined);
  assert.equal(verdict.green, false);
  assert.match(verdict.reason, /no report/);
});

test("leaves the record of the last integral result as the proof found it", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "gate-proofs-"));
  try {
    const record = path.join(dir, "integral-status.json");
    const machine = JSON.stringify({ outcome: "green", results: {} });
    writeFileSync(record, machine);
    const held = holdIntegralRecord(record);
    // The proof starts from its baseline's record, never an earlier proof's.
    assert.equal(existsSync(record), false);
    // Its own run publishes a violating result, which must not survive it.
    writeFileSync(
      record,
      JSON.stringify({ outcome: "failed", results: { mutation: { status: "failed" } } }),
    );
    held.restore();
    assert.equal(readFileSync(record, "utf8"), machine);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("leaves no record behind when the machine held none", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "gate-proofs-"));
  try {
    const record = path.join(dir, "integral-status.json");
    const held = holdIntegralRecord(record);
    writeFileSync(record, JSON.stringify({ outcome: "failed" }));
    held.restore();
    assert.equal(existsSync(record), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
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
