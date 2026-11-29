// The Entry Points. `make check-fast` runs `fast`; `make check` runs `change`
// (validation by change) unless MODE=integral selects integral validation.
//
//   fast      every fast Gate over its whole input; stops at the first failure
//   change    the checks the selection policy picks for the change, over the
//             scope it picks; stops at the first failure; inconclusive when
//             the required validation exceeds the budget
//   integral  every check over its whole input, periodic ones included; runs
//             every check even after one fails, and records the result for
//             validation by change to read
//
// Exit 0 green, 1 a check failed or a periodic failure covers the change,
// 3 inconclusive. reports/validation.json is the machine-readable result.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { changedPaths } from "./changes.mjs";
import { runners } from "./gates.mjs";
import { readGraph } from "./graph.mjs";
import { git, policyVersion, projectFiles, readJson } from "./lib.mjs";
import { select } from "./selection.mjs";

const RESULT = "reports/validation.json";
const INTEGRAL = "reports/integral-status.json";

function readIntegralStatus() {
  try {
    return JSON.parse(readFileSync(INTEGRAL, "utf8"));
  } catch {
    return undefined;
  }
}

function describeScope(scope) {
  if (!Array.isArray(scope)) return scope;
  const shown = scope.slice(0, 8).join(", ");
  return `${scope.length} file(s): ${shown}${scope.length > 8 ? ", …" : ""}`;
}

function summarize(plan, outcome) {
  const line = (label, checks, show) => {
    if (checks.length === 0) return;
    console.log(`${label}:`);
    for (const c of checks) console.log(`  - ${c.gate} [${c.id}]: ${show(c)}`);
  };
  console.log(`\n== ${plan.mode} validation, policy ${plan.policyVersion} ==`);
  if (plan.mode === "change") {
    console.log(
      `compared against ${plan.comparedAgainst ?? "nothing"} (${plan.comparison ?? "unresolved"})`,
    );
    console.log(plan.widened.length > 0 ? `widened: ${plan.widened.join("; ")}` : "not widened");
  }
  line(
    "passed",
    plan.checks.filter((c) => c.status === "passed"),
    (c) => describeScope(c.scope),
  );
  line(
    "failed",
    plan.checks.filter((c) => c.status === "failed" || c.status === "error"),
    (c) => `${c.status}, over ${describeScope(c.scope)}`,
  );
  line(
    "not applicable",
    plan.checks.filter((c) => c.status === "not-applicable"),
    (c) => (Array.isArray(c.scope) ? "no affected input" : c.scope),
  );
  line(
    "not run after the first failure",
    plan.checks.filter((c) => c.status === "not-run"),
    () => "skipped",
  );
  line(
    "left to periodic execution",
    plan.checks.filter((c) => c.status === "periodic"),
    (c) =>
      `last integral result: ${c.lastResult}${c.lastRun ? ` (${c.lastRun})` : ""}${c.blocks ? "; it covers this change" : ""}`,
  );
  if (plan.inconclusive)
    console.log(
      `INCONCLUSIVE: ${plan.inconclusive.reason}. Nothing was started. Decision needed: ${plan.inconclusive.decision}.`,
    );
  const claims = {
    green:
      plan.mode === "change"
        ? "GREEN for the scope listed above only; this is not an integral verification."
        : plan.mode === "integral"
          ? "GREEN: every check ran over its whole input. This is the result of this run, not a certification."
          : "GREEN: every fast Gate passed.",
    failed: "RED",
    inconclusive: "INCONCLUSIVE",
  };
  console.log(claims[outcome]);
}

const mode = process.argv[2];
if (!["fast", "change", "integral"].includes(mode)) {
  console.error("usage: node scripts/run-mode.mjs fast|change|integral");
  process.exit(2);
}
const policy = readJson("harness/policy.json");
policy.mutationEligible = readJson("harness/mutation.json").eligible;
const files = projectFiles();
const plan = select({
  mode,
  change: mode === "change" ? changedPaths() : undefined,
  graph: mode === "change" ? readGraph() : undefined,
  policy,
  files,
  integralStatus: readIntegralStatus(),
  version: policyVersion(),
});
plan.commit = git(["rev-parse", "--verify", "--quiet", "HEAD"]).out || undefined;
mkdirSync("reports", { recursive: true });
const save = (outcome) => writeFileSync(RESULT, JSON.stringify({ ...plan, outcome }, null, 2));

if (plan.inconclusive) {
  save("inconclusive");
  summarize(plan, "inconclusive");
  process.exit(3);
}

let failed = false;
for (const check of plan.checks) {
  if (check.status !== "selected") continue;
  if (failed && mode !== "integral") {
    check.status = "not-run";
    continue;
  }
  console.log(`\n▶ ${check.gate} [${check.id}] over ${describeScope(check.scope)}`);
  const started = Date.now();
  check.status = runners[check.id](check.scope);
  check.seconds = Math.round((Date.now() - started) / 1000);
  if (check.status !== "passed") {
    failed = true;
    console.error(
      `✘ ${check.gate} [${check.id}] ${check.status === "error" ? "did not complete" : "failed"}`,
    );
  } else console.log(`✔ ${check.gate} [${check.id}]`);
}

const blocking = plan.checks.filter((c) => c.status === "periodic" && c.blocks);
for (const c of blocking) {
  console.error(
    `✘ ${c.gate} [${c.id}]: its last integral run failed and its scope covers this change`,
  );
}
const outcome = failed || blocking.length > 0 ? "failed" : "green";
save(outcome);
if (mode === "integral") {
  const results = Object.fromEntries(
    plan.checks.map((c) => [
      c.id,
      { status: c.status, scope: Array.isArray(c.scope) ? "listed files" : c.scope },
    ]),
  );
  writeFileSync(
    INTEGRAL,
    JSON.stringify(
      {
        policyVersion: plan.policyVersion,
        commit: plan.commit,
        finishedAt: new Date().toISOString(),
        outcome,
        results,
      },
      null,
      2,
    ),
  );
}
summarize(plan, outcome);
process.exit(outcome === "green" ? 0 : 1);
