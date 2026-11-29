// A disposable copy of the project in its own throwaway repository, laid out
// as in this one (the project under examples/typescript/, the rest of the
// repository around it), with the base committed on main. Rehearsals change
// it freely.
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { git as git_, projectFiles, projectPrefix, repositoryRoot } from "./lib.mjs";

const IDENTITY = {
  GIT_AUTHOR_NAME: "rehearsal",
  GIT_AUTHOR_EMAIL: "rehearsal@localhost",
  GIT_COMMITTER_NAME: "rehearsal",
  GIT_COMMITTER_EMAIL: "rehearsal@localhost",
};

export function disposableCopy(label) {
  const root = mkdtempSync(path.join(tmpdir(), `${label}-`));
  const project = path.join(root, projectPrefix());
  for (const file of projectFiles()) {
    mkdirSync(path.dirname(path.join(project, file)), { recursive: true });
    cpSync(file, path.join(project, file), { verbatimSymlinks: true });
  }
  // The rest of the repository as committed: its CI config, and the files the
  // project's Guides link to outside the project.
  const repository = repositoryRoot();
  const outside = git_(["ls-files", "-z"], { cwd: repository })
    .out.split("\0")
    .filter((file) => file !== "" && !file.startsWith(projectPrefix()));
  for (const file of outside) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    cpSync(path.join(repository, file), path.join(root, file), { verbatimSymlinks: true });
  }
  symlinkSync(path.resolve("node_modules"), path.join(project, "node_modules"));

  const git = (...args) => {
    const result = spawnSync("git", args, {
      cwd: root,
      encoding: "utf8",
      env: { ...process.env, ...IDENTITY },
    });
    if (result.status !== 0) throw new Error(`git ${args.join(" ")}: ${result.stderr}`);
    return result.stdout.trim();
  };
  git("init", "-q", "-b", "main");
  // The linked node_modules is a symlink, which the project's "node_modules/"
  // ignore pattern does not match.
  writeFileSync(path.join(root, ".git/info/exclude"), `${projectPrefix()}node_modules\n`);
  git("add", ".");
  git("commit", "-qm", "base");

  return {
    root,
    project,
    git,
    read: (file) => readFileSync(path.join(project, file), "utf8"),
    write: (file, text) => {
      mkdirSync(path.dirname(path.join(project, file)), { recursive: true });
      writeFileSync(path.join(project, file), text);
    },
    edit(file, from, to) {
      const text = this.read(file);
      if (!text.includes(from))
        throw new Error(`${file} no longer contains ${JSON.stringify(from)}`);
      this.write(file, text.replace(from, to));
    },
    // Runs a command in the copy's project directory with its output shown.
    run(command, args, env = {}) {
      const clean = { ...process.env, ...env };
      delete clean.MUTATION_SCOPE;
      delete clean.MUTATION_BASE;
      const result = spawnSync(command, args, {
        cwd: project,
        stdio: "inherit",
        env: { ...clean, ...env },
      });
      return result.status;
    },
    report(file) {
      try {
        return JSON.parse(this.read(file));
      } catch {
        return undefined;
      }
    },
    remove: () => rmSync(root, { recursive: true, force: true }),
  };
}
