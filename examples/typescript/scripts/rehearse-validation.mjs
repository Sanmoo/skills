// Rehearses the full Entry Point's two modes on disposable copies of the
// project, with a controlled budget fixture where a scenario needs one. It is
// outside both Entry Points; its transcript is run output and is not
// committed - this script is what reproduces it.
//
//   1. a violation in an affected dependent is caught, by a selection that did
//      not widen
//   2. a shared configuration change widens the selection
//   3. a required validation beyond the budget is inconclusive and starts
//      nothing
//   4. integral validation runs the periodic check that validation by change
//      only reports
//   5. a periodic failure covers the changes in its scope and only those
//
// Usage: node scripts/rehearse-validation.mjs [scenario number...]
import { existsSync } from "node:fs";
import path from "node:path";
import { disposableCopy } from "./disposable-copy.mjs";

const check = (report, id) => report?.checks.find((c) => c.id === id);
const changeCopy = (label) => {
  const copy = disposableCopy(label);
  copy.git("switch", "-qc", "change");
  return copy;
};

const scenarios = {
  1: {
    title: "a violation in an affected dependent is caught by a selection that did not widen",
    run(expect) {
      const copy = changeCopy("rehearse-dependent");
      try {
        // The edit is to the domain model; the violation is in its unit test,
        // which the change does not touch and which now fails.
        copy.edit("src/lending/domain/loan.ts", "LOAN_PERIOD_DAYS = 21", "LOAN_PERIOD_DAYS = 14");
        const status = copy.run("make", ["check"]);
        const report = copy.report("reports/validation.json");
        const unit = check(report, "unit-tests");
        expect(status !== 0, "the Entry Point exits non-zero");
        expect(
          report?.widened.length === 0,
          `the selection did not widen (${report?.widened.join("; ")})`,
        );
        expect(
          report?.changed.join() === "src/lending/domain/loan.ts",
          "only the domain file changed",
        );
        expect(
          unit?.scope.includes("test/unit/lending/loan.test.ts"),
          "the dependent test is in scope",
        );
        expect(
          unit?.status === "failed",
          "the Unit tests Gate caught the violation in the dependent",
        );
      } finally {
        copy.remove();
      }
    },
  },
  2: {
    title: "a shared configuration change widens the selection",
    run(expect) {
      const copy = changeCopy("rehearse-widen");
      try {
        copy.edit(".prettierrc.json", '"printWidth": 100', '"printWidth": 100,\n  "semi": true');
        const status = copy.run("make", ["check"]);
        const report = copy.report("reports/validation.json");
        expect(status === 0, "the widened validation is green");
        expect(
          report?.widened.some((r) => r.includes(".prettierrc.json")),
          "it names the shared configuration",
        );
        const perChange =
          report?.checks.filter((c) => c.cadence === "change" && c.scope !== undefined) ?? [];
        const whole = perChange.filter((c) => c.id !== "mutation");
        expect(
          whole.every((c) => c.status === "passed"),
          "every other per-change check ran",
        );
        expect(
          check(report, "unit-tests")?.scope.length === 3,
          "a file-scoped check ran over its whole input, not the change",
        );
        expect(
          check(report, "mutation")?.status === "not-applicable",
          "Mutation kept its changed set: no source",
        );
        expect(
          check(report, "mutation-integral")?.status === "periodic",
          "the periodic check stayed periodic",
        );
      } finally {
        copy.remove();
      }
    },
  },
  3: {
    title: "a required validation beyond the budget is inconclusive and starts nothing",
    run(expect) {
      const copy = disposableCopy("rehearse-budget");
      try {
        // The budget fixture is part of the base, so the change itself does
        // not touch the policy.
        copy.edit("harness/policy.json", '"budgetSeconds": 2400', '"budgetSeconds": 1');
        copy.git("commit", "-qam", "budget fixture");
        copy.git("switch", "-qc", "change");
        copy.edit(
          "src/catalog/domain/book.ts",
          "export interface Book",
          "// A Book.\nexport interface Book",
        );
        const status = copy.run("make", ["check"]);
        const report = copy.report("reports/validation.json");
        expect(status !== 0, "the Entry Point exits non-zero");
        expect(report?.outcome === "inconclusive", "the outcome is inconclusive");
        expect(
          /decision|budget/.test(report?.inconclusive?.decision ?? ""),
          "it names the decision needed",
        );
        expect(
          report?.checks.every((c) => c.seconds === undefined),
          "no check was started",
        );
        expect(
          !existsSync(path.join(copy.project, "reports/mutation")),
          "the mutation run never started",
        );
      } finally {
        copy.remove();
      }
    },
  },
  4: {
    title: "integral validation runs the periodic check that validation by change only reports",
    run(expect) {
      const copy = changeCopy("rehearse-integral");
      try {
        copy.edit(
          "src/catalog/domain/book.ts",
          "export interface Book",
          "// A Book.\nexport interface Book",
        );
        const byChange = copy.run("make", ["check"]);
        const change = copy.report("reports/validation.json");
        expect(byChange === 0, "validation by change is green");
        expect(
          check(change, "mutation-integral")?.status === "periodic",
          "it only reports the periodic check",
        );
        expect(
          check(change, "mutation-integral")?.lastResult === "not recorded",
          "with no integral result yet",
        );
        const integral = copy.run("make", ["check", "MODE=integral"]);
        const record = copy.report("reports/integral-status.json");
        expect(integral === 0, "integral validation is green");
        expect(
          record?.results["mutation-integral"]?.status === "passed",
          "it ran the periodic check",
        );
        const after = copy.run("make", ["check"]);
        expect(after === 0, "validation by change reads the integral result");
        expect(
          check(copy.report("reports/validation.json"), "mutation-integral")?.lastResult ===
            "passed",
          "and reports the last integral result",
        );
      } finally {
        copy.remove();
      }
    },
  },
  5: {
    title: "a periodic failure covers the changes in its scope and only those",
    run(expect) {
      const copy = changeCopy("rehearse-periodic");
      try {
        const failed = {
          finishedAt: "fixture",
          results: { "mutation-integral": { status: "failed" } },
        };
        copy.write("reports/integral-status.json", JSON.stringify(failed));
        copy.write("docs/note.md", "# A note\n\nIndependent of the source.\n");
        const independent = copy.run("make", ["check"]);
        const free = copy.report("reports/validation.json");
        expect(independent === 0, "a demonstrably independent change proceeds");
        expect(
          check(free, "mutation-integral")?.lastResult === "failed",
          "with the failure still reported",
        );
        copy.edit(
          "src/catalog/domain/book.ts",
          "export interface Book",
          "// A Book.\nexport interface Book",
        );
        const covered = copy.run("make", ["check"]);
        const blocked = copy.report("reports/validation.json");
        expect(covered !== 0, "a change in the failed check's scope is not green");
        expect(
          check(blocked, "mutation-integral")?.blocks === true,
          "the failure is reported against it",
        );
      } finally {
        copy.remove();
      }
    },
  },
};

const wanted = process.argv.slice(2);
const results = [];
for (const [number, scenario] of Object.entries(scenarios)) {
  if (wanted.length > 0 && !wanted.includes(number)) continue;
  console.log(`\n######## Rehearsal ${number}: ${scenario.title}`);
  const failures = [];
  try {
    scenario.run((ok, what) => {
      console.log(`######## ${ok ? "✔" : "✘"} ${what}`);
      if (!ok) failures.push(what);
    });
  } catch (error) {
    failures.push(`the scenario could not run: ${error.message}`);
  }
  results.push({ number, title: scenario.title, failures });
}
console.log("\nRehearsal:");
for (const r of results) {
  console.log(
    `  ${r.failures.length === 0 ? "✔" : "✘"} ${r.number}. ${r.title}${r.failures.length ? ` - ${r.failures.join("; ")}` : ""}`,
  );
}
process.exit(results.every((r) => r.failures.length === 0) ? 0 : 1);
