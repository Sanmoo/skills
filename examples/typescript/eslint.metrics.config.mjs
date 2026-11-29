// Static metrics Gate, complexity: at most 10 per function in the application,
// its tests and its scenarios' support code. scripts/ is Harness tooling, a
// non-production target, and is excluded from this metric's traversal.
import tseslint from "typescript-eslint";

export default [
  {
    ignores: ["node_modules/", "dist/", "reports/", ".stryker-tmp/", "scripts/", "*.mjs", "*.cjs"],
  },
  {
    files: ["src/**/*.ts", "test/**/*.ts", "features/**/*.ts"],
    languageOptions: { parser: tseslint.parser },
    linterOptions: { reportUnusedDisableDirectives: "off" },
    rules: { complexity: ["error", { max: 10 }] },
  },
];
