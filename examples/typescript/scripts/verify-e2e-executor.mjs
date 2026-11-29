// Verifies, on a disposable copy, that the E2E Gate's executor fails rather
// than passes on a wrong assertion and on each case the E2E Contract names:
// no scenarios, an undefined step, a pending step, and an artifact that does
// not start. Each case runs the Gate's own command against the built artifact.
// It is outside both Entry Points.
import { disposableCopy } from "./disposable-copy.mjs";

const STEPS = "features/step_definitions/library_lending.steps.ts";
const FEATURE = "features/library_lending.feature";

const cases = [
  { name: "the unchanged scenarios", expectPass: true, prepare: () => {} },
  {
    name: "a wrong assertion",
    prepare: (copy) =>
      copy.edit(STEPS, 'assert.equal(body["open"], true);', 'assert.equal(body["open"], false);'),
  },
  {
    name: "no scenarios",
    prepare: (copy) => copy.write(FEATURE, "Feature: Lending the Books the Catalog holds\n"),
  },
  {
    name: "an undefined step",
    prepare: (copy) =>
      copy.edit(
        FEATURE,
        "    Then the Loan is refused because the Book was not found\n",
        "    Then the Loan is refused because the Book was not found\n    And the Borrower is told why\n",
      ),
  },
  {
    name: "a pending step",
    prepare: (copy) => {
      copy.edit(
        FEATURE,
        "    Then the Loan is refused because the Book was not found\n",
        "    Then the Loan is refused because the Book was not found\n    And the Borrower is told why\n",
      );
      copy.write(
        STEPS,
        `${copy.read(STEPS)}\nThen("the Borrower is told why", () => "pending");\n`,
      );
    },
  },
  {
    name: "an artifact that does not start",
    env: { E2E_ENTRY: "dist/broken.js" },
    prepare: (copy) =>
      copy.write("dist/broken.js", 'console.error("refusing to start");\nprocess.exit(1);\n'),
  },
];

const results = [];
for (const c of cases) {
  console.log(`\n######## E2E executor: ${c.name}`);
  const copy = disposableCopy("verify-e2e");
  try {
    if (copy.run("node_modules/.bin/tsc", ["-p", "tsconfig.build.json"]) !== 0)
      throw new Error("build failed");
    c.prepare(copy);
    const status = copy.run("node", ["scripts/run-e2e.mjs"], c.env);
    const ok = c.expectPass ? status === 0 : status !== 0;
    results.push({ name: c.name, status, ok });
  } catch (error) {
    results.push({ name: c.name, status: undefined, ok: false, error: error.message });
  } finally {
    copy.remove();
  }
}
console.log("\nE2E executor:");
for (const r of results) {
  console.log(`  ${r.ok ? "✔" : "✘"} ${r.name}: exit ${r.status}${r.error ? ` (${r.error})` : ""}`);
}
process.exit(results.every((r) => r.ok) ? 0 : 1);
