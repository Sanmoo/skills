<!-- Moved out of the TypeScript Stack Example for #31: a run's process records are not versioned in the target repository. Relative links reach the example's files from here. -->

# Interview answers

The fixed answers this example was generated from. They are recorded here so the same tree can be regenerated, and so the decisions can be reviewed without replaying the conversation.

The questions follow [the skill's interview](../../../skills/bootstrap-harness/INTERVIEW.md), in the order it asks them. Answers marked **confirmed** were accepted as-is by the user. The 2026-11-29 [acceptance run](SKILL-FEEDBACK.md#the-acceptance-run) reused them, as the maintainer authorized, from this file as it stood at the pinned commit `c31eeea`. Where the current text asks something they do not cover, or where an answer no longer fits it, the run did not invent an answer: it took the most conservative option consistent with the recorded ones and marked it **agent-proposed, needs maintainer confirmation**. Facts the run looked up or measured, which the interview leaves to the agent, are marked **agent-verified**.

## Domain

**Q1 - Purpose**: What does the system do, for whom, and what makes it worth building rather than buying?

A small public library lends the books it holds. The differentiator is the lending policy - who may borrow, for how long, and when a loan becomes overdue - not the catalogue behind it. Build it rather than buy it because the policy is the library's own.
**Confirmed.**

**Q2 - Subdomains**: Which areas of the problem exist, and what kind is each?

- **Lending** - _core_: the loan, the due date, and the return are where the library wins or loses.
- **Catalog** - _supporting_: specific to this library, but a solved problem it does not compete on.

**Confirmed.**

**Q3 - Bounded contexts**: Which contexts own one model and one language?

Two, mapped one to one with the subdomains: **Lending** (Loan, Borrower, Due Date, Return, Overdue) and **Catalog** (Book, Copy). Fewer, coarser contexts are preferred; these are already the coarsest split that keeps the languages apart. No third-party subdomain needs a context of its own; Postgres is infrastructure, not a context.
**Confirmed.**

**Q4 - Allowed dependencies**: Which context may call which, through what?

- `lending -> catalog`, only through `catalog`'s public interface.
- `catalog ->` nothing.
- The HTTP delivery root imports both public interfaces; it is not a bounded context.

The graph is acyclic.
**Confirmed.**

**Q5 - Shape**: Modular monolith or another shape?

Modular monolith, one module per bounded context. No ADR needed; this is the default.
**Confirmed.**

**Q6 - Language**: Which terms does each context own?

Written to [GLOSSARY.md](../../../examples/typescript/GLOSSARY.md) as they resolved. Sharpening applied during the interview: "book" (the work) was separated from "copy" (one physical unit); "checkout" and "rental" were rejected in favour of "loan"; "user" and "patron" were rejected in favour of "borrower"; "inventory" was rejected in favour of "catalog".
**Confirmed.**

**Q7 - Scenario language**: Which language does the business reviewer read the business scenarios in?

English, the language the interview and [GLOSSARY.md](../../../examples/typescript/GLOSSARY.md) are written in, so the same reviewer validates both without a translation. The scenarios use the glossary's terms rather than introducing a competing model. **Confirmed.**

**Q8 - Initial business scenarios**: Which business journeys must the initial portfolio cover?

Two, whose meaning the user approved before any step definition was written:

1. **Loan and Return** - given a Book registered in the Catalog, when a Borrower takes it on Loan, the Loan can be consulted; when its Return is recorded, a later consultation shows the Loan has been returned.
2. **Book absent from the Catalog** - when a Borrower tries to take a Book on Loan that is not in the Catalog, the Loan request is refused because the Book was not found.

The executable wording is in [features/library_lending.feature](../../../examples/typescript/features/library_lending.feature); together the journeys reach Catalog and Lending. **Confirmed.**

## Stack

**Q1 - Language and runtime**: TypeScript 5.9.3 on Node 22.23.2. **Confirmed.**

**Q2 - Deliverable and outermost edge**: HTTP service; the e2e scenarios drive the built service as a separate process over HTTP on the port it reports. **Confirmed.**

**Q3 - Infrastructure per context**: one Postgres 17.2 per context run in an ephemeral container by the integration and e2e tests; Lending owns the `lending` schema, Catalog owns the `catalog` schema. One instance is enough at this size; see [ADR 0001](../../../examples/typescript/docs/adr/0001-schema-per-context.md). **Confirmed.**

**Q4 - One tool per Gate Contract**:

| Gate Contract              | Tool                                                      | Version                  |
| -------------------------- | --------------------------------------------------------- | ------------------------ |
| Format                     | Prettier                                                  | 3.9.10                   |
| Lint                       | ESLint with typescript-eslint                             | 10.13.0 / 8.72.0         |
| Types                      | TypeScript (`tsc --noEmit`, strict)                       | 5.9.3                    |
| Unit tests                 | Vitest                                                    | 4.1.12                   |
| Integration tests          | Vitest with Testcontainers (`@testcontainers/postgresql`) | 4.1.12 / 12.2.1          |
| E2E tests                  | @cucumber/cucumber, with TypeScript steps loaded by tsx   | 13.3.0 / 4.23.15         |
| Mutation                   | Stryker with its Vitest runner                            | 10.0.0                   |
| Context boundaries         | dependency-cruiser                                        | 18.7.0                   |
| Dependency rule            | dependency-cruiser                                        | 18.7.0                   |
| Static metrics             | ESLint `complexity`, dependency-cruiser, jscpd            | 10.13.0 / 18.7.0 / 5.4.2 |
| Dependency vulnerabilities | npm audit (npm bundled with Node 22.23.2)                 | 10.9.8                   |
| Secrets                    | gitleaks                                                  | 8.30.1                   |
| Avoided terms              | the repository's own script                               | n/a                      |
| Guide pointers             | the repository's own script                               | n/a                      |

**Confirmed.** Cucumber is the Gherkin executor; tsx only loads the TypeScript steps, so the scenarios run directly rather than through Vitest. No tool needs a network service except npm audit's advisory database; that Gate is full-tier, so the fast Entry Point stays offline.

**Agent-verified** against the current text, which now asks for these checks:

- Stryker 10.0.0's Vitest runner supports the pinned Vitest 4.1.12: its peer range is `vitest >=2.0.0`, and the whole-codebase run below completed on it.
- Stryker has no per-context threshold, so `scripts/check-mutation.mjs` reads its JSON report and applies the overall and core limits itself.
- The Lint config also loads `@eslint/js` 10.0.1 and `globals` 17.14.0, pinned like every other dependency; they configure the Lint row's tools and are not tools of their own.

**Q5 - Version pinning**: npm dependencies are exact in `package.json` and locked in `package-lock.json`; gitleaks and Node are pinned in `mise.toml`. **Confirmed.**

**Agent-verified**: CI uses the npm bundled with Node 22.23.2, 10.9.8. The lockfile was generated with the local npm 12.0.2 and verified with `npm ci` under npm 10.9.8, which installed it cleanly.

**Q6 - Entry Point mechanism**: `make`, with `make check-fast` and `make check` as the two Entry Points. The full Entry Point has the two modes: validation by change, which `make check` runs by default, and integral validation, which `make check MODE=integral` runs. The check list, each check's impact, scope and cost, the validation budget and the periodic cadence live in `harness/policy.json`; no Guide lists the checks or their commands. **Confirmed.**

**Q7 - CI provider**: GitHub Actions. Its check workflow calls the full Entry Point for the repository and for this example; the scheduled integral workflow calls integral validation, whose periodic checks include the whole-codebase mutation run. The checkout must give each Gate what it measures: the history the Secrets Gate scans, and a base branch the Mutation Gate's changed-set comparison can resolve, so the example job in the check workflow fetches full history. **Confirmed.** GitHub Actions is a hosted provider, so the supervised-local-run ADR the current Contract allows does not apply.

**Pre-commit hook - agent-proposed, then confirmed by the maintainer on 2026-11-29, who had it installed.** Phase 5 asks for a pre-commit hook that calls the fast Entry Point; no recorded answer says how it is installed. This project is a subdirectory of the skills repository, and a hook installed for it would run on every commit to that repository. The run versioned the hook at `.githooks/pre-commit`, calling `make check-fast`, and did not install it, because installing sets `core.hooksPath` for the whole repository; the maintainer then chose to install it (`git config core.hooksPath examples/typescript/.githooks`), so the fast Entry Point runs before every commit to the skills repository.

**Q8 - Threshold departures**: none. Mutation 80% overall and 90% in core, complexity 10, zero cycles, duplication 3%, vulnerabilities high and critical only - all at the defaults. **Confirmed.**

**Q9 - Validation budget and periodic execution**: 2400 seconds for validating one change, recorded in `harness/policy.json`; there is no universal CI target. The whole-codebase mutation is the periodic check, because no reliable reduced scope exists for the code a change did not touch; it runs under integral validation on the scheduled weekly job and on demand. Validation by change reports it instead of running it. Between executions its protection is the reduced-scope mutation validation by change does run, and the residual risk is the unmutated code outside the change's affected scope; the scheduled run limits how long that gap stays open. Both statements, and the cadence, are recorded beside the check in `harness/policy.json`. Adopting the modes elsewhere measures the budget against that project's own cost. **Confirmed.**

**Agent-verified, the measured cost.** The current Mutation Contract asks for the whole-codebase cost to be measured before the cadence is approved: the mutant count and the test time per mutant, which depends on whether the runner can limit each mutant to the tests that cover it. Stryker's Vitest runner can (`coverageAnalysis: "perTest"`). On this tree the whole codebase has 311 mutants; with per-test coverage each ran 1.39 tests on average, and the whole run took 56 seconds to 3 minutes 41 seconds, the longer runs being spent on mutants that time out. Validation by change mutated all 11 production files of this branch in 135 seconds. The budget's widest required validation is estimated at 417 seconds from the policy's per-check costs.

**Agent-proposed, then confirmed by the maintainer on 2026-11-29: the cadence against that cost.** The weekly cadence was approved before the cost was measured, as the text then allowed. The run kept it: the measured cost fits a weekly run, and a different cadence would change a confirmed answer. The maintainer confirmed weekly in light of the measurement.

## Gate Proofs

Every Gate - all fourteen Contracts - is proved after wiring, one at a time, by introducing the violation the Gate Contract names. The proofs are defined in [scripts/gate-proofs.mjs](../../../examples/typescript/scripts/gate-proofs.mjs) and their outcomes are recorded in [GATE-PROOFS.md](GATE-PROOFS.md).
