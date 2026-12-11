# Library Lending

A small public library's lending system: an HTTP service whose two bounded contexts, Lending and Catalog, keep their data in Postgres. It is the TypeScript Stack Example of [bootstrap-harness](../../skills/bootstrap-harness/SKILL.md).

It is built against **TypeScript 5** (the pinned `typescript` in [package.json](package.json)), the compiler major its Gates fit. The scripts read the compiler's JavaScript API directly, in [check-avoided-terms.mjs](scripts/check-avoided-terms.mjs) and [delete-assertions.mjs](scripts/delete-assertions.mjs), and the lint and boundary tools reach it through typescript-eslint and dependency-cruiser. A tool that assumes another compiler major, or a compiler API this one does not provide, does not fit this example.

## Entry Points

- `make check` is the full Entry Point in its validation-by-change mode. It runs the checks [the selection policy](harness/policy.json) selects for the change against the base branch, over the scope each one names. Its green result covers that scope only: it never says the whole application was verified, and a periodic check it reports is not covered by it.
- `make check MODE=integral` is the full Entry Point's integral validation: every check over its whole input, the periodic ones included. Its green result says that run verified everything; it is not a lasting certification.
- `make check-fast` is the fast Entry Point: the fast Gates, offline, run by the [pre-commit hook](.githooks/pre-commit).
- A change is done only when `make check` is green for it. An inconclusive result is not green; it names the decision needed to proceed.

## The code is the source of truth

When a Guide and the code disagree, the code wins and the Guide gets fixed. Naming is the exception: when the code and [GLOSSARY.md](GLOSSARY.md) disagree, the glossary wins and the code gets fixed.

## Read next

- [GLOSSARY.md](GLOSSARY.md): before naming a type, function, route or scenario step.
- [docs/guides/architecture.md](docs/guides/architecture.md): before adding a module or a context, or a dependency between contexts.
- [docs/guides/coding-standards.md](docs/guides/coding-standards.md): before writing code.
- [docs/guides/testing-strategy.md](docs/guides/testing-strategy.md): before writing or changing a test or a scenario.
- [docs/adr/](docs/adr/): before revisiting a structural decision.
