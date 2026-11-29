// The change under validation: every path that differs from the comparison
// base, including uncommitted and untracked files. The selection and every
// changed-set Gate (Mutation) read it from here, so they share one base.
import { existsSync } from "node:fs";
import path from "node:path";
import { git, projectPrefix, readJson, repositoryRoot } from "./lib.mjs";

export function configuredBase(env = process.env, cwd = process.cwd()) {
  return env.MUTATION_BASE || readJson(path.join(cwd, "harness/policy.json")).base;
}

function resolveCommit(ref, cwd) {
  const direct = git(["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], { cwd });
  if (direct.ok) return direct.out;
  if (ref.includes("/")) return undefined;
  const remote = git(["rev-parse", "--verify", "--quiet", `origin/${ref}^{commit}`], { cwd });
  return remote.ok ? remote.out : undefined;
}

// The commit the change is measured against, or the reason it cannot be
// established.
export function comparisonPoint(base, cwd = process.cwd()) {
  const head = git(["rev-parse", "--verify", "--quiet", "HEAD"], { cwd });
  if (!head.ok) return { reason: "the repository has no commit to compare against" };
  const tip = resolveCommit(base, cwd);
  if (tip === undefined) return { reason: `the base "${base}" does not resolve` };
  const branch = git(["symbolic-ref", "--quiet", "--short", "HEAD"], { cwd });
  const baseName = base.replace(/^origin\//, "");
  const onBase = branch.ok ? branch.out === baseName : head.out === tip;
  if (onBase && head.out === tip) {
    // On the base branch itself, or detached at its tip: measure what landed
    // with the tip commit, against its first parent.
    const parent = git(["rev-parse", "--verify", "--quiet", "HEAD^1"], { cwd });
    if (!parent.ok) return { reason: "the base tip has no earlier commit to compare against" };
    return { commit: parent.out, how: `the tip commit of "${base}" against its first parent` };
  }
  const mergeBase = git(["merge-base", tip, "HEAD"], { cwd });
  if (!mergeBase.ok) return { reason: `HEAD shares no history with "${base}"` };
  return { commit: mergeBase.out, how: `the merge base with "${base}"` };
}

function split(out) {
  return out.split("\0").filter(Boolean);
}

export function changedPaths(env = process.env, cwd = process.cwd()) {
  const base = configuredBase(env, cwd);
  const point = comparisonPoint(base, cwd);
  if (point.commit === undefined)
    return { base, established: false, reason: point.reason, files: [] };
  const root = repositoryRoot(cwd);
  const prefix = projectPrefix(cwd);
  const diff = git(["diff", "--name-only", "--no-renames", "-z", point.commit], { cwd: root });
  const untracked = git(["ls-files", "--others", "--exclude-standard", "-z"], { cwd: root });
  if (!diff.ok || !untracked.ok) {
    return { base, established: false, reason: "the changed files could not be listed", files: [] };
  }
  const repoPaths = [...new Set([...split(diff.out), ...split(untracked.out)])].sort();
  const files = repoPaths.map((repoPath) => {
    const inside = repoPath.startsWith(prefix);
    return {
      repoPath,
      path: inside ? repoPath.slice(prefix.length) : undefined,
      outside: !inside,
      deleted: !existsSync(path.join(root, repoPath)),
    };
  });
  return { base, established: true, comparison: point.commit, how: point.how, files };
}
