// Avoided terms Gate: no identifier in source code contains a term listed
// under _Avoid_ in GLOSSARY.md. Identifiers come from the TypeScript parser,
// so strings and comments never count, and each is split on camelCase,
// snake_case and kebab-case boundaries before whole words are compared.
//
// Usage: node scripts/check-avoided-terms.mjs [files...]   (default: every
// source file in src, test, features and scripts). Exit 1 on a finding, 2 when
// the glossary or a file cannot be read.
import { readFileSync } from "node:fs";
import ts from "typescript";
import { matchesAny, projectFiles } from "./lib.mjs";

const SOURCES = ["{src,test,features,scripts}/**/*.{ts,mjs,cjs}"];

export function avoidedTerms(glossary) {
  return glossary
    .split("\n")
    .filter((line) => line.startsWith("_Avoid_:"))
    .flatMap((line) => line.slice("_Avoid_:".length).split(","))
    .map((term) => term.trim().toLowerCase())
    .filter(Boolean)
    .map((term) => term.split(/[\s-]+/));
}

export function words(identifier) {
  return identifier
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/[\s_\-$]+/)
    .filter(Boolean)
    .map((w) => w.toLowerCase());
}

function contains(sequence, term) {
  for (let i = 0; i + term.length <= sequence.length; i++) {
    if (term.every((word, j) => sequence[i + j] === word)) return true;
  }
  return false;
}

export function findings(file, text, terms) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const found = [];
  const visit = (node) => {
    if (ts.isIdentifier(node) || ts.isPrivateIdentifier(node)) {
      const split = words(node.text.replace(/^#/, ""));
      for (const term of terms) {
        if (contains(split, term)) {
          const { line, character } = source.getLineAndCharacterOfPosition(node.getStart());
          found.push(
            `${file}:${line + 1}:${character + 1} identifier "${node.text}" uses avoided term "${term.join(" ")}"`,
          );
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let terms;
  try {
    terms = avoidedTerms(readFileSync("GLOSSARY.md", "utf8"));
  } catch (error) {
    console.error(`Avoided terms: cannot read GLOSSARY.md: ${error.message}`);
    process.exit(2);
  }
  if (terms.length === 0) {
    console.error(
      "Avoided terms: GLOSSARY.md lists no _Avoid_ term, so the Gate would pass vacuously",
    );
    process.exit(2);
  }
  const requested = process.argv.slice(2);
  const files =
    requested.length > 0 ? requested : projectFiles().filter((f) => matchesAny(f, SOURCES));
  const all = [];
  for (const file of files) {
    try {
      all.push(...findings(file, readFileSync(file, "utf8"), terms));
    } catch (error) {
      console.error(`Avoided terms: cannot read ${file}: ${error.message}`);
      process.exit(2);
    }
  }
  for (const finding of all) console.error(finding);
  console.log(
    `Avoided terms: ${files.length} file(s), ${terms.length} terms, ${all.length} finding(s).`,
  );
  process.exit(all.length > 0 ? 1 : 0);
}
