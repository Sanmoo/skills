// Ordinary changed-set discovery, on throwaway repositories: what the
// selection and the Mutation Gate compare against, including the legitimate
// empty set.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { changedPaths } from "../../scripts/changes.mjs";

const roots = [];
after(() => roots.forEach((r) => rmSync(r, { recursive: true, force: true })));

function repository() {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), "changes-")));
  roots.push(root);
  const project = path.join(root, "app");
  mkdirSync(path.join(project, "harness"), { recursive: true });
  writeFileSync(path.join(project, "harness/policy.json"), '{ "base": "main" }');
  writeFileSync(path.join(project, "a.ts"), "1");
  const run = (...args) =>
    execFileSync("git", args, {
      cwd: root,
      encoding: "utf8",
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: "t",
        GIT_AUTHOR_EMAIL: "t@t",
        GIT_COMMITTER_NAME: "t",
        GIT_COMMITTER_EMAIL: "t@t",
      },
    });
  run("init", "-q", "-b", "main");
  run("add", ".");
  run("commit", "-qm", "base");
  return {
    root,
    project,
    run,
    write: (file, text) => {
      mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      writeFileSync(path.join(root, file), text);
    },
  };
}

const paths = (result) => result.files.map((f) => (f.outside ? `outside:${f.repoPath}` : f.path));

test("a branch measures its work against the merge base, uncommitted and untracked included", () => {
  const r = repository();
  r.run("switch", "-qc", "work");
  r.write("app/b.ts", "2");
  r.run("add", ".");
  r.run("commit", "-qm", "work");
  r.write("app/a.ts", "changed");
  r.write("app/c.ts", "untracked");
  r.write("README.md", "outside");
  const result = changedPaths({}, r.project);
  assert.equal(result.established, true);
  assert.deepEqual(paths(result), ["outside:README.md", "a.ts", "b.ts", "c.ts"]);
});

test("a new branch at the base tip with no work has the legitimate empty set", () => {
  const r = repository();
  r.run("switch", "-qc", "work");
  const result = changedPaths({}, r.project);
  assert.equal(result.established, true);
  assert.deepEqual(result.files, []);
});

test("on the base branch, or detached at its tip, the tip is measured against its first parent", () => {
  const r = repository();
  r.write("app/b.ts", "2");
  r.run("add", ".");
  r.run("commit", "-qm", "landed");
  assert.deepEqual(paths(changedPaths({}, r.project)), ["b.ts"]);
  r.run("switch", "-q", "--detach", "main");
  assert.deepEqual(paths(changedPaths({}, r.project)), ["b.ts"]);
});

test("a deleted file is part of the change and marked deleted", () => {
  const r = repository();
  r.run("switch", "-qc", "work");
  r.run("rm", "-q", "app/a.ts");
  const [file] = changedPaths({}, r.project).files;
  assert.deepEqual(file, { repoPath: "app/a.ts", path: "a.ts", outside: false, deleted: true });
});

test("a change that cannot be established says why", () => {
  const r = repository();
  assert.match(changedPaths({ MUTATION_BASE: "nowhere" }, r.project).reason, /does not resolve/);
  assert.match(changedPaths({}, r.project).reason, /no earlier commit/);
  r.run("switch", "-q", "--orphan", "unrelated");
  r.write("app/harness/policy.json", '{ "base": "main" }');
  r.run("add", ".");
  r.run("commit", "-qm", "unrelated");
  assert.match(changedPaths({}, r.project).reason, /shares no history/);
});

test("MUTATION_BASE replaces the policy's base for the selection and Mutation alike", () => {
  const r = repository();
  r.run("switch", "-qc", "work");
  r.write("app/b.ts", "2");
  r.run("add", ".");
  r.run("commit", "-qm", "work");
  assert.deepEqual(changedPaths({ MUTATION_BASE: "work" }, r.project).files.length, 1);
  assert.equal(changedPaths({ MUTATION_BASE: "work" }, r.project).base, "work");
});
