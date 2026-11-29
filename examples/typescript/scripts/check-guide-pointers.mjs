// Guide pointers Gate: every relative link and file path a Guide names
// resolves, and every command it names is an Entry Point or a mode of the full
// one. harness/guide-pointers.json lists the guides, the project's tools and
// the Entry Points. Exit 1 on a finding, 2 when there is no Guide to check.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { matchesAny, projectFiles, readJson } from "./lib.mjs";

function* spans(text) {
  let fenced = false;
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (fenced) {
      yield { n: i + 1, kind: "code", text: line.trim() };
      continue;
    }
    for (const [, target] of line.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      yield { n: i + 1, kind: "link", text: target };
    }
    for (const [, code] of line.matchAll(/`([^`]+)`/g))
      yield { n: i + 1, kind: "code", text: code.trim() };
  }
}

export function commandFinding(code, { tools, entryPoints }) {
  const [first, ...rest] = code.split(/\s+/);
  if (!tools.includes(first) || rest.length === 0) return undefined;
  const command = code.replace(/\s+/g, " ");
  return entryPoints.includes(command)
    ? undefined
    : `names "${command}", which is not an Entry Point`;
}

export function pathFinding(code, guide, exists) {
  if (/[\s<>*{}$]|:\/\//.test(code)) return undefined;
  const target = code.replace(/[#:].*$/, "");
  const first = target.split("/")[0];
  const pathLike =
    target.startsWith("./") || target.startsWith("../") || (target.includes("/") && exists(first));
  if (!pathLike) return undefined;
  const candidates = [target, path.join(path.dirname(guide), target)];
  return candidates.some(exists) ? undefined : `names the path ${code}, which does not exist`;
}

export function linkFinding(target, guide, exists) {
  if (/^([a-z][a-z0-9+.-]*:|#)/i.test(target)) return undefined;
  const file = decodeURIComponent(target.split("#")[0]);
  return exists(path.join(path.dirname(guide), file))
    ? undefined
    : `links to ${target}, which does not exist`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const config = readJson("harness/guide-pointers.json");
  const guides = projectFiles().filter((f) => matchesAny(f, config.guides));
  if (guides.length === 0) {
    console.error("Guide pointers: no Guide found, so the Gate would pass vacuously");
    process.exit(2);
  }
  const findings = [];
  for (const guide of guides) {
    for (const { n, kind, text } of spans(readFileSync(guide, "utf8"))) {
      const finding =
        kind === "link"
          ? linkFinding(text, guide, existsSync)
          : (commandFinding(text, config) ?? pathFinding(text, guide, existsSync));
      if (finding !== undefined) findings.push(`${guide}:${n} ${finding}`);
    }
  }
  for (const finding of findings) console.error(finding);
  console.log(`Guide pointers: ${guides.length} guide(s), ${findings.length} finding(s).`);
  process.exit(findings.length > 0 ? 1 : 0);
}
