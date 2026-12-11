<!-- Moved out of the TypeScript Stack Example for #31: a run's process records are not versioned in the target repository. Relative links reach the example's files from here. -->

# Gate Proofs

The record of the Gate Proofs the 2026-11-29 [acceptance run](SKILL-FEEDBACK.md#the-acceptance-run) ran, one Gate at a time. Each proof is defined in [scripts/gate-proofs.mjs](../../../examples/typescript/scripts/gate-proofs.mjs), which applies the violation to the clean tree, runs the Entry Point of the Gate's tier (`make check-fast`, or `make check` in its validation-by-change mode), attributes the red result from the Entry Point's own report, `reports/validation.json`, and restores the tree. The run writes its raw report to `reports/gate-proofs.json`, which is not committed. A proof counts only when exactly one check failed, it is the Gate under proof, its analysis completed (a crash is reported as `error`, not as a finding), and a declared scope was analyzed exactly as declared; [test/harness/gate-proofs.test.mjs](../../../examples/typescript/test/harness/gate-proofs.test.mjs) tests those rules.

These outcomes belong to the tree they ran against: every proof ran at `f225d85`. On that branch every change widens the selection, because the whole example and the CI config differ from `main`, so each full-tier proof ran every per-change check over its whole input and stopped at the first red one. The commits after `f225d85` change the rehearsal's disposable copy and these records, not a Gate's analysis, its config, or the proof file, so the proofs were not re-run for them. A later change needs its own run.

Tool versions are locked in [package-lock.json](../../../examples/typescript/package-lock.json) and [mise.toml](../../../examples/typescript/mise.toml). Every Gate is **adopted**: it runs under the day-zero defaults in both modes of the full Entry Point (and in the fast one when its tier is fast), it enforces its Contract, and its repeatable proof turned the Entry Point of its tier red because of it.

| Gate                       | Tier, Entry Point       | Tool and version                                       | Violation                                                                                                                      | Outcome                 | Failing Gate               | State   |
| -------------------------- | ----------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------- | -------------------------- | ------- |
| Format                     | fast, `make check-fast` | Prettier 3.9.10                                        | misindent one line of `src/catalog/domain/book.ts`                                                                             | red because of the Gate | Format                     | adopted |
| Lint                       | fast, `make check-fast` | ESLint 10.13.0, typescript-eslint 8.72.0               | add an unused variable to `registerBook` in `src/catalog/domain/book.ts`                                                       | red because of the Gate | Lint                       | adopted |
| Types                      | fast, `make check-fast` | TypeScript 5.9.3                                       | pass a number where `registerBook` takes the title string                                                                      | red because of the Gate | Types                      | adopted |
| Unit tests                 | fast, `make check-fast` | Vitest 4.1.12                                          | invert the Overdue condition in `src/lending/domain/loan.ts`                                                                   | red because of the Gate | Unit tests                 | adopted |
| Context boundaries         | fast, `make check-fast` | dependency-cruiser 18.7.0                              | import the Catalog's non-public `domain/book.ts` from Lending                                                                  | red because of the Gate | Context boundaries         | adopted |
| Dependency rule            | fast, `make check-fast` | dependency-cruiser 18.7.0                              | import the `pg` database client package in `src/lending/domain/loan.ts`                                                        | red because of the Gate | Dependency rule            | adopted |
| Static metrics             | fast, `make check-fast` | ESLint 10.13.0, dependency-cruiser 18.7.0, jscpd 5.4.2 | a function with eleven independent branches                                                                                    | red because of the Gate | Static metrics             | adopted |
| Secrets                    | fast, `make check-fast` | gitleaks 8.30.1                                        | add `config/proof.env` holding a well-formed fake AWS access key                                                               | red because of the Gate | Secrets                    | adopted |
| Avoided terms              | fast, `make check-fast` | `scripts/check-avoided-terms.mjs` on TypeScript 5.9.3  | rename the Borrower's local name in `takeOnLoan` to `patron`                                                                   | red because of the Gate | Avoided terms              | adopted |
| Guide pointers             | fast, `make check-fast` | `scripts/check-guide-pointers.mjs`                     | point the architecture link in `AGENTS.md` at a missing file                                                                   | red because of the Gate | Guide pointers             | adopted |
| Integration tests          | full, `make check`      | Vitest 4.1.12, @testcontainers/postgresql 12.2.1       | map a Book's title from the id column in the Catalog adapter                                                                   | red because of the Gate | Integration tests          | adopted |
| E2E tests                  | full, `make check`      | @cucumber/cucumber 13.3.0, tsx 4.23.15                 | drop the Loan creation route from the shipped composition in `src/main.ts`                                                     | red because of the Gate | E2E tests                  | adopted |
| Dependency vulnerabilities | full, `make check`      | npm audit (npm bundled with Node 22.23.2)              | lock `lodash` 4.17.4, which has published critical advisories                                                                  | red because of the Gate | Dependency vulnerabilities | adopted |
| Mutation                   | full, `make check`      | Stryker 10.0.0 with its Vitest runner                  | delete the assertions of every test that covers the Loan, at the unit and the integration level; the core score fell to 28.57% | red because of the Gate | Mutation                   | adopted |

## Changed-set Gate: Mutation

Mutation is the only Gate that analyzes the files changed relative to a base, so its proof declares its input through `MUTATION_SCOPE`. For that execution only, the declaration replaces the changed-set selection.

- **Declared:** `src/lending/domain/loan.ts`
- **Analyzed:** `src/lending/domain/loan.ts`, as `reports/mutation/scope.json` recorded it.

The assertions are deleted by [scripts/delete-assertions.mjs](../../../examples/typescript/scripts/delete-assertions.mjs) from the Lending unit and integration tests and from the delivery handlers' integration tests, which also cover the Loan. Deleting them from the Lending tests alone left the core score at 51.43%: red, but with the handlers' tests still killing mutants of the declared file.

Ordinary changed-set discovery is verified separately in [test/harness/changes.test.mjs](../../../examples/typescript/test/harness/changes.test.mjs), including its legitimate empty set. The refusal of an empty, missing, or ineligible declaration is verified in [test/harness/gates.test.mjs](../../../examples/typescript/test/harness/gates.test.mjs).

## Beside the proofs

- [scripts/verify-e2e-executor.mjs](../../../examples/typescript/scripts/verify-e2e-executor.mjs) shows that the E2E executor fails on each of these cases: a wrong assertion, no scenarios, an undefined step, a pending step, and an artifact that does not start.
- [scripts/rehearse-validation.mjs](../../../examples/typescript/scripts/rehearse-validation.mjs) rehearses the two modes on disposable copies, in five scenarios:
  - a violation in an affected dependent is caught by a selection that did not widen;
  - a shared configuration change widens the selection;
  - a required validation beyond the budget is inconclusive and starts nothing;
  - integral validation runs the periodic mutation that validation by change only reports;
  - a periodic failure covers the changes in its scope and only those.
