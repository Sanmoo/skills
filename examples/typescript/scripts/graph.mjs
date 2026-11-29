// The project's dependency information, from dependency-cruiser: which
// project file each file imports, and the imports it could not place.
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";

const ROOTS = ["src", "test", "features"];
const OUTPUT = "reports/graph.json";

export function readGraph() {
  mkdirSync("reports", { recursive: true });
  const result = spawnSync(
    "node_modules/.bin/depcruise",
    ["--config", ".dependency-cruiser.base.cjs", "-T", "json", "-f", OUTPUT, ...ROOTS],
    { encoding: "utf8" },
  );
  if (result.status !== 0) {
    return {
      imports: new Map(),
      unresolved: [`dependency-cruiser failed: ${result.stderr.trim()}`],
    };
  }
  return graphFrom(JSON.parse(readFileSync(OUTPUT, "utf8")));
}

// Turns a dependency-cruiser result into the project's import edges. An import
// it could not resolve is reported, never read as independence.
export function graphFrom(cruise) {
  const imports = new Map();
  const unresolved = [];
  for (const module of cruise.modules) {
    if (module.source.startsWith("node_modules/")) continue;
    const targets = [];
    for (const dependency of module.dependencies) {
      if (dependency.couldNotResolve)
        unresolved.push(`${module.source} imports ${dependency.module}`);
      else if (!dependency.coreModule && !dependency.resolved.startsWith("node_modules/")) {
        targets.push(dependency.resolved);
      }
    }
    imports.set(module.source, targets);
  }
  return { imports, unresolved };
}
