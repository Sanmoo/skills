<!-- Moved out of the TypeScript Stack Example for #31: a run's process records are not versioned in the target repository. Relative links reach the example's files from here. -->

# What the run exposed in the skill

This tree is the result of the greenfield acceptance run of `bootstrap-harness` that [#27](https://github.com/Sanmoo/skills/issues/27) asked for, after the adoption run of [#24](https://github.com/Sanmoo/skills/issues/24) changed Gate Contract obligations. Its gaps are listed below with the skill-text fix each one proposes; the fixes are made in a separate commit after this record, so the run's evidence stays tied to the text it followed. The previous greenfield run, on 2026-11-20, kept its own record in this file; git history holds it.

## The acceptance run

- **When and where.** 2026-11-29, in a fresh session, on branch `acceptance/greenfield-2026-11-29` of Sanmoo/skills.
- **Pinned skill text.** `skills/bootstrap-harness/` at `c31eeea3a37b61b182ca5ed2700bddcf647216ca`, the `main` HEAD when the run started. The run did not edit the skill text.
- **Who.** An agent conducted the run. The maintainer authorized reusing their recorded answers, [INTERVIEW-ANSWERS.md](INTERVIEW-ANSWERS.md) as it stood at the pinned commit, as their interview answers. Where the current text asks something those answers do not cover, or where an answer no longer fits it, the run took the most conservative option consistent with them and marked it **agent-proposed, needs maintainer confirmation** in that file. There are two:
  - the whole-codebase mutation's weekly cadence, kept, but now to be confirmed against the cost the run measured (stack Q9);
  - the pre-commit hook, versioned at `.githooks/pre-commit` but not installed, because installing it sets `core.hooksPath` for the whole skills repository (stack Q7).

  The maintainer confirmed both after the run, on 2026-11-29: the weekly cadence stands, and the hook is installed.

- **What the session did.** It deleted `examples/typescript/` and regenerated it from an empty directory, following the greenfield path of [SKILL.md](../../../skills/bootstrap-harness/SKILL.md) from phase 1 (selecting the path) to the final report. It did not consult the old example's code while generating. It reused two parts of the old tree that are interview answers rather than code: the glossary (the answer to domain Q6) and the approved scenario wording (domain Q8). It also saw the old CI workflows, which live at the repository root. The old tree was read only afterwards, to diff against.
- **Outcome.** The run reached the final report. All fourteen Gates are adopted, each with a Gate Proof red because of its own Gate, recorded in [GATE-PROOFS.md](GATE-PROOFS.md) at `f225d85`. The other evidence, run on the tree at `f0bb299`:
  - the [rehearsal](../../../examples/typescript/scripts/rehearse-validation.mjs) of both modes passed all five scenarios;
  - the [E2E executor verification](../../../examples/typescript/scripts/verify-e2e-executor.mjs) passed all six cases;
  - `make check MODE=integral` was green: the whole-codebase mutation scored 88.10% overall and 97.98% in core over 311 mutants;
  - `make check-fast` was green.

  `make check` in its validation-by-change mode and the repository's own `make check` were green on the final tree of the run record.

## Gaps and fixes

The run surfaced 1 and 2 while following the text, and 3 and 4 while proving and testing the Gates.

1. **On the greenfield path the mutation cost cannot be measured before the cadence is approved.** The Mutation Contract now says the whole-codebase cost "is measured before the cadence is approved". The greenfield path approves the cadence in the stack interview (phase 3, Q9), before the Walking Skeleton exists (phase 4), so there is nothing to measure. This run measured the cost in phase 5 (311 mutants, 1.39 tests per mutant with per-test coverage, under four minutes) and left the recorded weekly cadence for the maintainer to confirm. Proposed fix: on the greenfield path, the stack interview approves a provisional cadence; phase 5 measures the whole-codebase cost on the Walking Skeleton, and the maintainer confirms or revises the cadence before phase 5 is done. **Changes a Gate Contract obligation (Mutation) and phase 5's Done when.**
2. **Nothing asks how the pre-commit hook is installed.** Phase 5 says "make the pre-commit hook call the fast one". The stack interview has no question for it, and installing a hook changes local git configuration. In a project that is a subdirectory of a larger repository, as here, it also changes every commit to that repository. Proposed fix: the stack interview's Entry Point question also settles how the pre-commit hook is versioned and who installs it. Changes interview wording only; **no Gate Contract obligation or Done when changes.**
3. **The Mutation Gate Proof's "core tests" missed a test outside the core context.** The proof deletes "the assertions of the core tests that cover one core domain file". Here the delivery handlers' integration tests also cover the Loan, and they are not core tests. Deleting only the Lending tests' assertions left the core score at 51.43%. That is red at these thresholds, but with mutants of the declared file still killed. In another tree the same tests could keep the score above the threshold. Proposed fix: delete the assertions of every test that covers the declared file, at every level the mutation run executes, wherever that test lives. **Changes a Gate Contract obligation (Mutation's Gate Proof).**
4. **The delivery root's adapter has no test level.** The Integration tests Contract says each test "drives a context against real instances of its infrastructure". The HTTP server over `node:http` belongs to the delivery root, which is not a context. The Scope rule still puts it under Mutation, so the first mutation run scored 78.46% overall, below 80%, until an integration test drove the server. Proposed fix: the Integration tests Contract also covers the delivery root's adapters against their real infrastructure, and phase 4 asks for those tests. **Changes a Gate Contract obligation (Integration tests) and phase 4's text.**

## Run defects, not skill gaps

The skill already stated these rules; the run broke them and corrected itself in the example, with no change to the skill text:

- the Secrets Gate Proof's definition held its fake AWS key as one literal, so the Secrets Gate went red on the clean tree in the first full run. The proof now assembles the key at run time;
- the rehearsal's disposable copy committed the linked `node_modules`, a symlink that the `node_modules/` ignore pattern does not match. The Secrets Gate's tree copy then followed the link and crashed, and three scenarios failed. The copy now excludes the link and copies symlinks as links;
- the disposable copy at first held only the project and `.github/`, so `AGENTS.md`'s link into `skills/` broke the copy's own Guide pointers Gate and three scenarios failed again. The copy now carries the rest of the repository as committed (`f0bb299`), and the whole rehearsal was re-run on that tree;
- the selection's file-scoped lists were not sorted, so equivalent inputs could list the same scope in another order. A harness test caught it, and the lists are now sorted.

## Not reproduced, deliberately

- **The old tree's `gate-proofs` workflow.** The skill asks for the proofs to be executable and kept out of both Entry Points, not for a workflow that runs them; [scripts/gate-proofs.mjs](../../../examples/typescript/scripts/gate-proofs.mjs) is the executable proof file.
- **The old tree's script layout.** This tree has its own: the same rules, from the current text, in different files. The diff against the old tree surfaced no rule that the old example carried and the current text omits.

## Environment notes (not skill defects)

- Docker was available through the host socket, and the network reached the npm registry and its advisory database, so no Gate was blocked.
- The local npm is 12.0.2. The lockfile was generated with it and verified with `npm ci` under npm 10.9.8, the version CI uses.
- The user's global mise config failed to build an unrelated tool (PHP), so this project's gitleaks pin was installed by name.
- `make` reports a failing recipe as status 2, so the proof runner and the rehearsal read the outcome from `reports/validation.json`, not from the exit status.
