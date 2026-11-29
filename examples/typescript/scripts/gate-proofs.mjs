// The Gate Proofs: one deliberate violation per Gate, applied to the clean
// tree one at a time, with the Entry Point of the Gate's tier run on it - the
// fast one, or the full one in its validation-by-change mode. A proof counts
// only when the Entry Point's own report shows that exactly one check failed,
// that it is the Gate under proof, that its analysis completed, and, for a
// declared scope, that it analyzed exactly the declared files. Every
// violation is restored, even after a failure. This file is outside both
// Entry Points.
//
// Usage: node scripts/gate-proofs.mjs [gate name...]
// The raw report goes to reports/gate-proofs.json, which is not committed.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { deleteAssertions } from "./delete-assertions.mjs";
import { git } from "./lib.mjs";

const replace = (file, from, to) => ({
  file,
  apply: (text) => {
    if (!text.includes(from)) throw new Error(`${file} no longer contains ${JSON.stringify(from)}`);
    return text.replace(from, to);
  },
});
const create = (file, content) => ({ file, create: content });
const transform = (file, apply) => ({ file, apply });

const ELEVEN_BRANCHES = `
export function shelfMark(n: number): string {
  if (n === 1) return "a";
  if (n === 2) return "b";
  if (n === 3) return "c";
  if (n === 4) return "d";
  if (n === 5) return "e";
  if (n === 6) return "f";
  if (n === 7) return "g";
  if (n === 8) return "h";
  if (n === 9) return "i";
  if (n === 10) return "j";
  return "k";
}
`;

const LODASH = {
  version: "4.17.4",
  resolved: "https://registry.npmjs.org/lodash/-/lodash-4.17.4.tgz",
  integrity:
    "sha512-6X37Sq9KCpLSXEh8uM12AKYlviHPNNk4RxiGBn4cmKGJinbXBneWIV7iE/nXkM928O7ytHcHb6+X6Svl0f4hXg==",
  license: "MIT",
};

const json = (text) => JSON.parse(text);
const stringify = (value) => `${JSON.stringify(value, null, 2)}\n`;

export const proofs = [
  {
    gate: "Format",
    tier: "fast",
    violation: "misindent one line of src/catalog/domain/book.ts",
    edits: [replace("src/catalog/domain/book.ts", "  const trimmed", "     const trimmed")],
  },
  {
    gate: "Lint",
    tier: "fast",
    violation: "add an unused variable to registerBook in src/catalog/domain/book.ts",
    edits: [
      replace(
        "src/catalog/domain/book.ts",
        "  const trimmed",
        "  const unused = 0;\n  const trimmed",
      ),
    ],
  },
  {
    gate: "Types",
    tier: "fast",
    violation: "pass a number where registerBook takes the title string",
    edits: [
      replace(
        "src/catalog/application/catalog-service.ts",
        "registerBook(this.newId(), title)",
        "registerBook(this.newId(), title.length)",
      ),
    ],
  },
  {
    gate: "Unit tests",
    tier: "fast",
    violation: "invert the Overdue condition in src/lending/domain/loan.ts",
    edits: [replace("src/lending/domain/loan.ts", "today > loan.dueDate", "today <= loan.dueDate")],
  },
  {
    gate: "Context boundaries",
    tier: "fast",
    violation: "import the Catalog's non-public domain/book.ts from Lending",
    edits: [
      replace(
        "src/lending/application/lending-service.ts",
        "export interface LoanRepository",
        'export type { Book } from "../../catalog/domain/book.js";\n\nexport interface LoanRepository',
      ),
    ],
  },
  {
    gate: "Dependency rule",
    tier: "fast",
    violation: "import the pg database client in src/lending/domain/loan.ts",
    edits: [
      replace(
        "src/lending/domain/loan.ts",
        "export type Day",
        'export type { Pool } from "pg";\n\nexport type Day',
      ),
    ],
  },
  {
    gate: "Static metrics",
    tier: "fast",
    violation: "a function with eleven independent branches in src/catalog/domain/book.ts",
    edits: [transform("src/catalog/domain/book.ts", (text) => text + ELEVEN_BRANCHES)],
  },
  {
    gate: "Secrets",
    tier: "fast",
    violation: "add config/proof.env holding a well-formed fake AWS access key",
    // Assembled at run time, so this file itself never holds a well-formed key.
    edits: [
      create("config/proof.env", `AWS_ACCESS_KEY_ID=${["AKIA", "Z7QJ2W4K5N6P3R2T"].join("")}\n`),
    ],
  },
  {
    gate: "Avoided terms",
    tier: "fast",
    violation: "rename the Borrower's local name in takeOnLoan to patron",
    edits: [
      transform("src/lending/domain/loan.ts", (text) => {
        const from =
          "const name = borrower.trim();\n  if (name.length === 0) throw new BorrowerRequired();";
        if (!text.includes(from) || !text.includes("borrower: name,"))
          throw new Error("takeOnLoan changed");
        return text
          .replace(
            from,
            "const patron = borrower.trim();\n  if (patron.length === 0) throw new BorrowerRequired();",
          )
          .replace("borrower: name,", "borrower: patron,");
      }),
    ],
  },
  {
    gate: "Guide pointers",
    tier: "fast",
    violation: "point the architecture link in AGENTS.md at a missing file",
    edits: [
      replace(
        "AGENTS.md",
        "](docs/guides/architecture.md)",
        "](docs/guides/architecture-missing.md)",
      ),
    ],
  },
  {
    gate: "Integration tests",
    tier: "full",
    violation: "map a Book's title from the id column in the Catalog adapter",
    edits: [
      replace(
        "src/catalog/adapters/postgres-book-repository.ts",
        "title: row.title }",
        "title: row.id }",
      ),
    ],
  },
  {
    gate: "E2E tests",
    tier: "full",
    violation: "drop the Loan creation route from the shipped composition in src/main.ts",
    edits: [replace("src/main.ts", '  "POST /lending/loans": lending.takeOnLoan,\n', "")],
  },
  {
    gate: "Dependency vulnerabilities",
    tier: "full",
    violation: "lock lodash 4.17.4, which has published critical advisories",
    edits: [
      transform("package.json", (text) => {
        const manifest = json(text);
        manifest.dependencies.lodash = LODASH.version;
        return stringify(manifest);
      }),
      transform("package-lock.json", (text) => {
        const lock = json(text);
        lock.packages[""].dependencies.lodash = LODASH.version;
        lock.packages["node_modules/lodash"] = LODASH;
        return stringify(lock);
      }),
    ],
  },
  {
    gate: "Mutation",
    tier: "full",
    violation:
      "delete the assertions of the core Lending tests that cover the Loan, at the unit and the integration level",
    declared: ["src/lending/domain/loan.ts"],
    edits: [
      transform("test/unit/lending/loan.test.ts", deleteAssertions),
      transform("test/integration/lending/lending.test.ts", deleteAssertions),
      transform("test/integration/http/handlers.test.ts", deleteAssertions),
    ],
  },
];

// Decides whether one proof's run proved its Gate, from the Entry Point's own
// report and, for a declared scope, the Gate's record of what it analyzed.
export function attribute(proof, validation, scopeRecord) {
  if (validation === undefined) return { proved: false, reason: "the Entry Point wrote no report" };
  const expectedMode = proof.tier === "fast" ? "fast" : "change";
  if (validation.mode !== expectedMode) {
    return { proved: false, reason: `ran the ${validation.mode} mode, not ${expectedMode}` };
  }
  if (validation.outcome !== "failed")
    return { proved: false, reason: `the outcome was ${validation.outcome}` };
  const red = validation.checks.filter((c) => c.status === "failed" || c.status === "error");
  if (red.length === 0) return { proved: false, reason: "no check failed" };
  if (red.length > 1)
    return { proved: false, reason: `several checks failed: ${red.map((c) => c.gate).join(", ")}` };
  const [failing] = red;
  if (failing.gate !== proof.gate)
    return { proved: false, reason: `${failing.gate} failed instead`, failingGate: failing.gate };
  if (failing.status !== "failed") {
    return {
      proved: false,
      reason: `${failing.gate} did not complete its analysis`,
      failingGate: failing.gate,
    };
  }
  if (proof.declared !== undefined) {
    if (scopeRecord === undefined)
      return { proved: false, reason: "the analyzed scope was not recorded" };
    const same = (a, b) =>
      Array.isArray(a) && Array.isArray(b) && [...a].sort().join() === [...b].sort().join();
    if (!same(scopeRecord.declared, proof.declared))
      return { proved: false, reason: "the declared scope did not reach the Gate" };
    if (!same(scopeRecord.analyzed, proof.declared)) {
      return {
        proved: false,
        reason: `analyzed ${JSON.stringify(scopeRecord.analyzed)}, not the declared files`,
      };
    }
  }
  return { proved: true, failingGate: failing.gate };
}

const readReport = (file) => {
  try {
    return json(readFileSync(file, "utf8"));
  } catch {
    return undefined;
  }
};

async function apply(edits) {
  const originals = [];
  try {
    for (const edit of edits) {
      if (edit.create !== undefined) {
        if (existsSync(edit.file)) throw new Error(`${edit.file} already exists`);
        originals.push({ file: edit.file, created: true });
        mkdirSync(path.dirname(edit.file), { recursive: true });
        writeFileSync(edit.file, edit.create);
      } else {
        const text = readFileSync(edit.file, "utf8");
        originals.push({ file: edit.file, text });
        writeFileSync(edit.file, await edit.apply(text));
      }
    }
  } catch (error) {
    restore(originals);
    throw error;
  }
  return originals;
}

function restore(originals) {
  for (const original of [...originals].reverse()) {
    if (original.created) {
      rmSync(original.file, { force: true });
      const dir = path.dirname(original.file);
      if (dir !== "." && existsSync(dir) && readdirSync(dir).length === 0)
        rmSync(dir, { recursive: true });
    } else writeFileSync(original.file, original.text);
  }
}

async function prove(proof) {
  const originals = await apply(proof.edits);
  try {
    rmSync("reports/validation.json", { force: true });
    rmSync("reports/mutation/scope.json", { force: true });
    const env = { ...process.env };
    delete env.MUTATION_SCOPE;
    if (proof.declared !== undefined) env.MUTATION_SCOPE = proof.declared.join(",");
    const target = proof.tier === "fast" ? "check-fast" : "check";
    const run = spawnSync("make", [target, "MODE=change"], { stdio: "inherit", env });
    const validation = readReport("reports/validation.json");
    const scopeRecord = readReport("reports/mutation/scope.json");
    return {
      gate: proof.gate,
      tier: proof.tier,
      entryPoint: proof.tier === "fast" ? "make check-fast" : "make check",
      violation: proof.violation,
      exitStatus: run.status,
      declared: proof.declared,
      analyzed: proof.declared === undefined ? undefined : (scopeRecord?.analyzed ?? "unavailable"),
      ...attribute(proof, validation, scopeRecord),
    };
  } finally {
    restore(originals);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dirty = git(["status", "--porcelain", "--", "."]).out;
  if (dirty !== "") {
    console.error(`Gate Proofs run on a clean tree; commit or set aside:\n${dirty}`);
    process.exit(2);
  }
  const wanted = process.argv.slice(2);
  const selected = wanted.length === 0 ? proofs : proofs.filter((p) => wanted.includes(p.gate));
  const results = [];
  for (const proof of selected) {
    console.log(`\n######## Gate Proof: ${proof.gate} - ${proof.violation}`);
    results.push(await prove(proof));
    const last = results.at(-1);
    console.log(
      `######## ${proof.gate}: ${last.proved ? "red because of the Gate" : `NOT PROVED (${last.reason})`}`,
    );
  }
  const commit = git(["rev-parse", "HEAD"]).out;
  mkdirSync("reports", { recursive: true });
  writeFileSync(
    "reports/gate-proofs.json",
    stringify({ commit, finishedAt: new Date().toISOString(), results }),
  );
  const left = git(["status", "--porcelain", "--", "."]).out;
  if (left !== "") {
    console.error(`The tree was not restored:\n${left}`);
    process.exit(2);
  }
  console.log("\nGate Proofs:");
  for (const r of results)
    console.log(
      `  ${r.proved ? "✔" : "✘"} ${r.gate}: ${r.proved ? "red because of the Gate" : r.reason}`,
    );
  process.exit(results.every((r) => r.proved) ? 0 : 1);
}
