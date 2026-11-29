// The Gherkin executor's config. Strict mode fails undefined and pending
// steps; scripts/run-e2e.mjs fails a run that executed no scenario.
export default {
  paths: ["features/**/*.feature"],
  import: ["features/support/**/*.ts", "features/step_definitions/**/*.ts"],
  strict: true,
  format: ["progress", "message:reports/e2e/messages.ndjson"],
};
