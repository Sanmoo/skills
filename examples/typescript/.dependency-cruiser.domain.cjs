// Dependency rule Gate: a context's domain model imports nothing outside its
// own domain folder - no package, no Node built-in, no adapter or application
// module.
const { options } = require("./.dependency-cruiser.base.cjs");

module.exports = {
  forbidden: [
    {
      name: "domain-imports-only-domain",
      comment: "a domain model stays free of infrastructure, framework and adapter code",
      severity: "error",
      from: { path: "^src/([^/]+)/domain/" },
      to: { pathNot: "^src/$1/domain/" },
    },
  ],
  options,
};
