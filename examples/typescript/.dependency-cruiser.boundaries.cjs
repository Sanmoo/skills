// Context boundaries Gate: the rules are generated from the context map in
// harness/contexts.json, so the map is declared in one place.
const { options } = require("./.dependency-cruiser.base.cjs");
const { contexts, deliveryRoots } = require("./harness/contexts.json");

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const names = Object.keys(contexts);
const forbidden = [];

for (const from of names) {
  for (const to of names) {
    if (from === to) continue;
    const allowed = contexts[from].dependsOn.includes(to);
    forbidden.push(
      allowed
        ? {
            name: `${from}-to-${to}-not-public`,
            comment: `${from} may import ${to} only through src/${to}/index.ts`,
            severity: "error",
            from: { path: `^src/${from}/` },
            to: { path: `^src/${to}/`, pathNot: `^src/${to}/index\\.ts$` },
          }
        : {
            name: `${from}-to-${to}-not-allowed`,
            comment: `the context map declares no dependency from ${from} to ${to}`,
            severity: "error",
            from: { path: `^src/${from}/` },
            to: { path: `^src/${to}/` },
          },
    );
  }
}

for (const root of deliveryRoots) {
  forbidden.push({
    name: `delivery-root-not-public`,
    comment: `${root} reaches a context only through its public interface`,
    severity: "error",
    from: { path: `^${escape(root)}` },
    to: { path: `^src/(${names.join("|")})/`, pathNot: `^src/(${names.join("|")})/index\\.ts$` },
  });
}

forbidden.push({
  name: "undeclared-module",
  comment: "every module under src/ belongs to a declared context or delivery root",
  severity: "error",
  from: {},
  to: {
    path: "^src/",
    pathNot: [...names.map((n) => `^src/${n}/`), ...deliveryRoots.map((r) => `^${escape(r)}`)],
  },
});

module.exports = { forbidden, options };
