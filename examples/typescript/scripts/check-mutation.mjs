// Mutation Gate. Selects the files to mutate, runs Stryker on exactly those,
// and applies harness/mutation.json's thresholds to its JSON report: overall,
// and to the modules of the contexts harness/contexts.json classifies as core.
//
//   node scripts/check-mutation.mjs           validation by change: the files
//                                             changed relative to the base
//   node scripts/check-mutation.mjs --whole   the whole codebase (periodic)
//
// MUTATION_SCOPE (comma-separated paths) declares a Gate Proof's input: for
// that execution only it replaces the changed set. Exit 0 passes, 1 is a
// score below its threshold, 2 means the analysis did not complete.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { changedPaths } from "./changes.mjs";
import { projectFiles, RECORDS, readJson } from "./lib.mjs";

const REPORT = "reports/mutation/mutation.json";
const SCOPE = RECORDS.mutationScope;

const DETECTED = new Set(["Killed", "Timeout"]);
const UNDETECTED = new Set(["Survived", "NoCoverage"]);

export function declaredScope(value, { eligible, exists }) {
  const files = value
    .split(",")
    .map((f) => f.trim())
    .filter(Boolean);
  if (files.length === 0) return { error: "MUTATION_SCOPE is set but declares no file" };
  for (const file of files) {
    if (!exists(file)) return { error: `MUTATION_SCOPE names a missing file: ${file}` };
    if (!eligible.test(file)) return { error: `MUTATION_SCOPE names an ineligible file: ${file}` };
  }
  return { files: [...new Set(files)].sort() };
}

export function scores(report, corePrefixes) {
  const tally = { overall: [0, 0], core: [0, 0] };
  for (const [file, { mutants }] of Object.entries(report.files)) {
    const isCore = corePrefixes.some((prefix) => file.startsWith(prefix));
    for (const { status } of mutants) {
      const index = DETECTED.has(status) ? 0 : UNDETECTED.has(status) ? 1 : undefined;
      if (index === undefined) continue;
      tally.overall[index]++;
      if (isCore) tally.core[index]++;
    }
  }
  const score = ([detected, undetected]) =>
    detected + undetected === 0 ? undefined : (100 * detected) / (detected + undetected);
  return {
    overall: score(tally.overall),
    core: score(tally.core),
    mutants: tally.overall[0] + tally.overall[1],
  };
}

function selection(whole, { eligible, env }) {
  const all = projectFiles().filter((f) => eligible.test(f));
  if (whole) {
    if (env.MUTATION_SCOPE !== undefined) {
      return { error: "MUTATION_SCOPE cannot narrow the whole-codebase run; unset it" };
    }
    return { mode: "whole codebase", files: all };
  }
  if (env.MUTATION_SCOPE !== undefined) {
    const declared = declaredScope(env.MUTATION_SCOPE, { eligible, exists: existsSync });
    if (declared.error !== undefined) return declared;
    console.log(
      `Mutation: MUTATION_SCOPE is in effect and replaces the changed set: ${declared.files.join(", ")}`,
    );
    return { mode: "declared", declared: declared.files, files: declared.files };
  }
  const change = changedPaths(env);
  if (!change.established) {
    console.log(
      `Mutation: the changed set cannot be established (${change.reason}); mutating the whole codebase.`,
    );
    return { mode: "whole codebase (changed set not established)", files: all };
  }
  const files = change.files
    .filter((f) => !f.outside && !f.deleted && eligible.test(f.path))
    .map((f) => f.path);
  return { mode: `changed relative to ${change.base}`, files };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const thresholds = readJson("harness/mutation.json");
  const { contexts } = readJson("harness/contexts.json");
  const corePrefixes = Object.entries(contexts)
    .filter(([, c]) => c.kind === "core")
    .map(([name]) => `src/${name}/`);
  const eligible = new RegExp(thresholds.eligible);
  const chosen = selection(process.argv.includes("--whole"), { eligible, env: process.env });
  mkdirSync("reports/mutation", { recursive: true });
  rmSync(REPORT, { force: true });
  if (chosen.error !== undefined) {
    console.error(`Mutation: ${chosen.error}`);
    writeFileSync(SCOPE, JSON.stringify({ error: chosen.error }, null, 2));
    process.exit(2);
  }
  const record = {
    mode: chosen.mode,
    declared: chosen.declared,
    requested: chosen.files,
    analyzed: [],
  };
  if (chosen.files.length === 0) {
    writeFileSync(SCOPE, JSON.stringify(record, null, 2));
    console.log("Mutation: no changed production source, nothing to mutate.");
    process.exit(0);
  }
  console.log(`Mutation: mutating ${chosen.files.length} file(s), ${chosen.mode}.`);
  const result = spawnSync(
    "node_modules/.bin/stryker",
    ["run", "--mutate", chosen.files.join(",")],
    {
      stdio: "inherit",
    },
  );
  const report = (() => {
    try {
      return readJson(REPORT);
    } catch {
      return undefined;
    }
  })();
  if (result.status !== 0 || report === undefined) {
    writeFileSync(SCOPE, JSON.stringify({ ...record, analyzed: "unavailable" }, null, 2));
    console.error("Mutation: Stryker did not complete; no score was measured.");
    process.exit(2);
  }
  record.analyzed = Object.keys(report.files).sort();
  writeFileSync(SCOPE, JSON.stringify(record, null, 2));
  if (chosen.declared !== undefined && record.analyzed.join() !== chosen.declared.join()) {
    console.error(`Mutation: analyzed ${record.analyzed.join(", ")}, not the declared scope.`);
    process.exit(2);
  }
  const { overall, core, mutants } = scores(report, corePrefixes);
  const show = (s) => (s === undefined ? "n/a" : `${s.toFixed(2)}%`);
  console.log(
    `Mutation: ${mutants} mutants; overall ${show(overall)} (minimum ${thresholds.overall}%), core ${show(core)} (minimum ${thresholds.core}%).`,
  );
  const failures = [];
  if (overall !== undefined && overall < thresholds.overall)
    failures.push(`overall score ${show(overall)} is below ${thresholds.overall}%`);
  if (core !== undefined && core < thresholds.core)
    failures.push(`core score ${show(core)} is below ${thresholds.core}%`);
  for (const failure of failures) console.error(`Mutation: ${failure}`);
  process.exit(failures.length > 0 ? 1 : 0);
}
