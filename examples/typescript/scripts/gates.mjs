// How each check in harness/policy.json runs. Every runner returns "passed",
// "failed" (the analysis completed and reported a finding) or "error" (the
// analysis did not complete), so a crash is never mistaken for a finding.
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readlinkSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { git, readJson, repositoryRoot } from "./lib.mjs";

const bin = (tool) => `node_modules/.bin/${tool}`;

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: "inherit", encoding: "utf8", ...options });
  return result.status ?? 2;
}

function capture(command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: "utf8", maxBuffer: 1 << 28, ...options });
  return { status: result.status ?? 2, out: result.stdout ?? "", err: result.stderr ?? "" };
}

const byExit = (status) => (status === 0 ? "passed" : status === 1 ? "failed" : "error");
const listOr = (scope, whole) => (Array.isArray(scope) ? scope : whole);

function readReport(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return undefined;
  }
}

function vitest(config, scope, name) {
  const report = `reports/${name}/results.json`;
  rmSync(report, { force: true });
  const status = run(bin("vitest"), [
    "run",
    "--config",
    config,
    "--reporter=default",
    "--reporter=json",
    `--outputFile.json=${report}`,
    ...listOr(scope, []),
  ]);
  const result = readReport(report);
  if (result === undefined || result.numTotalTests === 0) return "error";
  if (result.numFailedTests > 0) return "failed";
  if (status !== 0 || result.numFailedTestSuites > 0) return "error";
  return "passed";
}

function cruise(config, scope, name) {
  const report = `reports/${name}.json`;
  const result = capture(bin("depcruise"), [
    "--config",
    config,
    "-T",
    "json",
    "-f",
    report,
    ...listOr(scope, ["src"]),
  ]);
  const cruised = readReport(report);
  if (cruised === undefined) {
    console.error(result.err);
    return "error";
  }
  for (const v of cruised.summary.violations) {
    console.error(`  ${v.rule.name}: ${v.from} → ${v.to}`);
  }
  return cruised.summary.error > 0 ? "failed" : "passed";
}

function contextMapFindings() {
  const { contexts, deliveryRoots } = readJson("harness/contexts.json");
  const findings = [];
  const visit = (name, trail) => {
    if (trail.includes(name))
      findings.push(`the context map has a cycle: ${[...trail, name].join(" → ")}`);
    else for (const next of contexts[name]?.dependsOn ?? []) visit(next, [...trail, name]);
  };
  for (const name of Object.keys(contexts)) {
    visit(name, []);
    for (const target of contexts[name].dependsOn) {
      if (!(target in contexts))
        findings.push(`${name} depends on an undeclared context: ${target}`);
    }
  }
  const declared = new Set([
    ...Object.keys(contexts),
    ...deliveryRoots.map((r) => r.replace(/^src\/|\/$/g, "")),
  ]);
  for (const entry of git([
    "ls-files",
    "--cached",
    "--others",
    "--exclude-standard",
    "src",
  ]).out.split("\n")) {
    const top = entry.split("/")[1];
    if (top !== undefined && !declared.has(top))
      findings.push(`src/${top} is not in the context map`);
  }
  return [...new Set(findings)];
}

function secrets() {
  const root = repositoryRoot();
  mkdirSync("reports/secrets", { recursive: true });
  // The working tree as git sees it, tracked and untracked, without ignored files.
  const tree = mkdtempSync(path.join(tmpdir(), "secrets-tree-"));
  try {
    const listed = git(["ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
      cwd: root,
    });
    if (!listed.ok) return "error";
    for (const file of listed.out.split("\0").filter(Boolean)) {
      const from = path.join(root, file);
      if (!existsSync(from)) continue;
      mkdirSync(path.dirname(path.join(tree, file)), { recursive: true });
      // A symlink is scanned as the link it is, never followed out of the tree.
      if (lstatSync(from).isSymbolicLink()) symlinkSync(readlinkSync(from), path.join(tree, file));
      else copyFileSync(from, path.join(tree, file));
    }
    const config = path.resolve(".gitleaks.toml");
    const common = [
      "--config",
      config,
      "--redact",
      "--no-banner",
      "--exit-code",
      "99",
      "--report-format",
      "json",
    ];
    const workingTree = run("gitleaks", [
      "dir",
      tree,
      ...common,
      "--report-path",
      path.resolve("reports/secrets/tree.json"),
    ]);
    // The tree's own history: every commit reachable from HEAD, not every ref
    // the machine holds.
    const history = run("gitleaks", [
      "git",
      root,
      "--log-opts=HEAD",
      ...common,
      "--report-path",
      path.resolve("reports/secrets/history.json"),
    ]);
    const statuses = [workingTree, history];
    if (statuses.some((s) => s !== 0 && s !== 99)) return "error";
    return statuses.includes(99) ? "failed" : "passed";
  } finally {
    rmSync(tree, { recursive: true, force: true });
  }
}

function vulnerabilities() {
  const result = capture("npm", ["audit", "--json"]);
  const audit = (() => {
    try {
      return JSON.parse(result.out);
    } catch {
      return undefined;
    }
  })();
  const counts = audit?.metadata?.vulnerabilities;
  if (counts === undefined) {
    console.error(result.err || result.out);
    return "error";
  }
  const serious = Object.values(audit.vulnerabilities ?? {}).filter((v) =>
    ["high", "critical"].includes(v.severity),
  );
  for (const v of serious) console.error(`  ${v.severity}: ${v.name} ${v.range}`);
  return counts.high + counts.critical > 0 ? "failed" : "passed";
}

export const runners = {
  format: (scope) =>
    byExit(
      run(bin("prettier"), [
        "--check",
        "--ignore-unknown",
        "--no-error-on-unmatched-pattern",
        ...listOr(scope, ["."]),
      ]),
    ),
  lint: (scope) =>
    byExit(
      run(bin("eslint"), ["--max-warnings", "0", "--no-warn-ignored", ...listOr(scope, ["."])]),
    ),
  types: () => {
    const result = capture(bin("tsc"), ["-p", "tsconfig.json"]);
    process.stdout.write(result.out);
    if (result.status === 0) return "passed";
    return /error TS\d+/.test(result.out) ? "failed" : "error";
  },
  "unit-tests": (scope) => vitest("vitest.unit.config.ts", scope, "unit"),
  "context-boundaries": (scope) => {
    const findings = contextMapFindings();
    for (const finding of findings) console.error(`  ${finding}`);
    const graph = cruise(".dependency-cruiser.boundaries.cjs", scope, "boundaries");
    return graph === "error" ? "error" : findings.length > 0 ? "failed" : graph;
  },
  "dependency-rule": (scope) => cruise(".dependency-cruiser.domain.cjs", scope, "dependency-rule"),
  "static-metrics": () => {
    const complexity = byExit(
      run(bin("eslint"), [
        "--no-config-lookup",
        "-c",
        "eslint.metrics.config.mjs",
        "--max-warnings",
        "0",
        "src",
        "test",
        "features",
      ]),
    );
    const cycles = cruise(".dependency-cruiser.cycles.cjs", ["src", "test", "features"], "cycles");
    const duplication = byExit(run(bin("jscpd"), ["--config", ".jscpd.json", "--silent"]));
    const all = [complexity, cycles, duplication];
    if (all.includes("error")) return "error";
    return all.includes("failed") ? "failed" : "passed";
  },
  secrets,
  "avoided-terms": (scope) =>
    byExit(run("node", ["scripts/check-avoided-terms.mjs", ...listOr(scope, [])])),
  "guide-pointers": () => byExit(run("node", ["scripts/check-guide-pointers.mjs"])),
  "harness-tests": () => byExit(run("node", ["--test", "test/harness/*.test.mjs"])),
  "integration-tests": (scope) => vitest("vitest.integration.config.ts", scope, "integration"),
  "e2e-tests": () => {
    // Built before run: the scenarios exercise the artifact as it ships.
    rmSync("dist", { recursive: true, force: true });
    if (run(bin("tsc"), ["-p", "tsconfig.build.json"]) !== 0) return "error";
    return byExit(run("node", ["scripts/run-e2e.mjs"]));
  },
  "dependency-vulnerabilities": vulnerabilities,
  mutation: () => byExit(run("node", ["scripts/check-mutation.mjs"])),
  "mutation-integral": () => byExit(run("node", ["scripts/check-mutation.mjs", "--whole"])),
};
