// Shared helpers for the Harness scripts. Every path they return is relative
// to this project's directory unless it says otherwise.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

export function git(args, options = {}) {
  const result = spawnSync("git", args, { encoding: "utf8", ...options });
  return { ok: result.status === 0, out: (result.stdout ?? "").trim(), err: result.stderr ?? "" };
}

// The project's path inside its repository, such as "examples/typescript/".
export function projectPrefix(cwd = process.cwd()) {
  return execFileSync("git", ["rev-parse", "--show-prefix"], { cwd, encoding: "utf8" }).trim();
}

export function repositoryRoot(cwd = process.cwd()) {
  return execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd, encoding: "utf8" }).trim();
}

// The project's files as git sees them: tracked plus untracked, minus ignored,
// minus files deleted from the working tree.
export function projectFiles() {
  const listed = git(["ls-files", "--cached", "--others", "--exclude-standard", "-z"]).out;
  const deleted = new Set(git(["ls-files", "--deleted", "-z"]).out.split("\0").filter(Boolean));
  return listed
    .split("\0")
    .filter(Boolean)
    .filter((file) => !deleted.has(file))
    .sort();
}

// Glob matching for the policy: "**" spans directories, "*" stays within one,
// and "{a,b}" picks an alternative.
export function globToRegExp(glob) {
  let source = "";
  let braces = 0;
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*" && glob[i + 1] === "*") {
      source += glob[i + 2] === "/" ? "(?:.*/)?" : ".*";
      i += glob[i + 2] === "/" ? 2 : 1;
    } else if (c === "*") source += "[^/]*";
    else if (c === "?") source += "[^/]";
    else if (c === "{") {
      braces++;
      source += "(?:";
    } else if (c === "}" && braces > 0) {
      braces--;
      source += ")";
    } else if (c === "," && braces > 0) source += "|";
    else source += c.replace(/[.+^$()|[\]{}\\]/g, "\\$&");
  }
  return new RegExp(`^${source}$`);
}

export function matchesAny(file, globs) {
  return globs.some((glob) => globToRegExp(glob).test(file));
}

// The records a run writes and reads afterwards. One module owns their paths,
// so the writer of a record and the reader that depends on it cannot drift
// apart: validation's result, the scope the Mutation Gate analyzed, and the
// last integral result validation by change reads.
export const RECORDS = {
  validation: "reports/validation.json",
  mutationScope: "reports/mutation/scope.json",
  integralStatus: "reports/integral-status.json",
};

export function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

export function sha256(text) {
  return createHash("sha256").update(text).digest("hex");
}

export function policyVersion(file = "harness/policy.json") {
  return sha256(readFileSync(file, "utf8")).slice(0, 12);
}

export function toPosix(file) {
  return file.split(path.sep).join("/");
}
