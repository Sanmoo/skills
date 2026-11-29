// Deterministic selection: from the change, the dependency information and the
// versioned policy, decide which checks run over which scope. It does no I/O,
// so equivalent inputs always give the same plan.
import { matchesAny } from "./lib.mjs";

function dependentsOf(seeds, { imports, declared, files }) {
  const reverse = new Map();
  for (const [from, targets] of imports) {
    for (const target of targets) reverse.set(target, [...(reverse.get(target) ?? []), from]);
  }
  const affected = new Set(seeds);
  const queue = [...seeds];
  while (queue.length > 0) {
    const file = queue.shift();
    const next = [...(reverse.get(file) ?? [])];
    for (const rule of declared) {
      if (matchesAny(file, [rule.on]))
        next.push(...files.filter((f) => matchesAny(f, [rule.dependents])));
    }
    for (const dependent of next) {
      if (!affected.has(dependent)) {
        affected.add(dependent);
        queue.push(dependent);
      }
    }
  }
  return affected;
}

function wideningReasons(change, graph, policy) {
  const reasons = [];
  if (!change.established) reasons.push(`the change cannot be established: ${change.reason}`);
  for (const file of change.files) {
    if (file.outside) {
      reasons.push(
        matchesAny(file.repoPath, policy.sharedConfigurationOutsideProject)
          ? `shared configuration outside the project changed: ${file.repoPath}`
          : `a changed path lies outside the project the policy covers: ${file.repoPath}`,
      );
    } else if (matchesAny(file.path, policy.sharedConfiguration)) {
      reasons.push(`shared configuration changed: ${file.path}`);
    }
  }
  for (const entry of graph.unresolved) reasons.push(`an import the graph cannot place: ${entry}`);
  return reasons;
}

function estimate(check, scope) {
  const perFile = check.costSecondsPerFile ?? 0;
  return check.costSeconds + (Array.isArray(scope) ? perFile * scope.length : 0);
}

function wholeInput(check, files) {
  return check.scope === "files"
    ? files.filter((f) => matchesAny(f, check.appliesTo)).sort()
    : "whole input";
}

function changeModeEntry(check, context) {
  const { widened, affected, changedSource, established, files } = context;
  if (check.scope === "changed") {
    if (!established)
      return { status: "selected", scope: "whole codebase (change not established)" };
    return changedSource.length > 0
      ? { status: "selected", scope: changedSource }
      : { status: "not-applicable", scope: [] };
  }
  if (widened) return { status: "selected", scope: wholeInput(check, files) };
  const touched = [...affected].filter((f) => matchesAny(f, check.appliesTo)).sort();
  if (touched.length === 0) return { status: "not-applicable", scope: [] };
  if (check.scope === "files") {
    const present = touched.filter((f) => files.includes(f));
    return present.length > 0
      ? { status: "selected", scope: present }
      : { status: "not-applicable", scope: [] };
  }
  return { status: "selected", scope: "whole input" };
}

function periodicEntry(check, context, integralStatus) {
  const last = integralStatus?.results?.[check.id];
  const lastResult = last === undefined ? "not recorded" : last.status;
  const inScope =
    context.widened || [...context.affected].some((f) => matchesAny(f, check.appliesTo));
  return {
    status: "periodic",
    scope: "whole input, under integral validation",
    lastResult,
    lastRun: integralStatus?.finishedAt,
    blocks: lastResult === "failed" && inScope,
    cadence: check.periodic.cron,
  };
}

export function select({ mode, change, graph, policy, files, integralStatus, version }) {
  const plan = { mode, policyVersion: version, budgetSeconds: policy.budgetSeconds, checks: [] };
  if (mode === "fast" || mode === "integral") {
    for (const check of policy.checks) {
      if (mode === "fast" && check.tier !== "fast") continue;
      const redundant =
        mode === "integral" && check.cadence === "change" && check.scope === "changed";
      plan.checks.push({
        ...pick(check),
        status: redundant ? "not-applicable" : "selected",
        scope: redundant ? "covered by its periodic whole-codebase run" : wholeInput(check, files),
      });
    }
    return plan;
  }

  const present = change.files.filter((f) => !f.outside && !f.deleted).map((f) => f.path);
  const deleted = change.files.filter((f) => !f.outside && f.deleted).map((f) => f.path);
  const reasons = wideningReasons(change, graph, policy);
  const affected = dependentsOf([...present, ...deleted], {
    imports: graph.imports,
    declared: policy.declaredDependencies,
    files,
  });
  const eligible = new RegExp(policy.mutationEligible ?? "^src/.+\\.ts$");
  const context = {
    widened: reasons.length > 0,
    affected,
    established: change.established,
    changedSource: present.filter((f) => eligible.test(f)),
    files,
  };
  Object.assign(plan, {
    base: change.base,
    comparison: change.comparison,
    comparedAgainst: change.how,
    widened: reasons,
    changed: present,
    deleted,
    outside: change.files.filter((f) => f.outside).map((f) => f.repoPath),
    affected: [...affected].filter((f) => !deleted.includes(f)).sort(),
  });
  for (const check of policy.checks) {
    const entry =
      check.cadence === "periodic"
        ? periodicEntry(check, context, integralStatus)
        : changeModeEntry(check, context);
    plan.checks.push({ ...pick(check), ...entry });
  }
  const selected = plan.checks.filter((c) => c.status === "selected");
  plan.requiredSeconds = selected.reduce(
    (sum, c) =>
      sum +
      estimate(
        policy.checks.find((p) => p.id === c.id),
        c.scope,
      ),
    0,
  );
  if (plan.requiredSeconds > policy.budgetSeconds) {
    plan.inconclusive = {
      reason: `the required validation is estimated at ${plan.requiredSeconds} s, beyond the approved budget of ${policy.budgetSeconds} s`,
      decision:
        "approve a larger budget in harness/policy.json for this change, split the change, or run integral validation",
    };
  }
  return plan;
}

function pick(check) {
  return { id: check.id, gate: check.gate, tier: check.tier, cadence: check.cadence };
}
