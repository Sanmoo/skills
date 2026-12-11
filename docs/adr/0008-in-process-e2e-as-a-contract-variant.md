# Meet the E2E tests Gate Contract with an In-process E2E variant

## Context

The [E2E tests Gate Contract](../../skills/bootstrap-harness/GATE-CONTRACTS.md#e2e-tests) required the deliverable, built as it ships, through its outermost edge, and adoption criteria specialize a Contract but never relax it. A deliverable that is a CLI over several external systems makes that route expensive or impractical offline: the project needs fake executables, local servers and a process per scenario, and a maintainer may still want the level for the readable, business-approved scenarios it carries. On [Sanmoo/remote-workstation](https://github.com/Sanmoo/remote-workstation) the scenarios therefore ran in process, the stricter reading left the Gate pending whatever the project recorded, and the "break the route so no lower-level test sees the break first" proof could not hold once integration tests reached the same entry. [Sanmoo/skills#35](https://github.com/Sanmoo/skills/issues/35) records the gap, and its spec settles it.

## Considered Options

- **Keep the strict reading, so such a Gate stays pending:** rejected because it makes the Contract stricter than the maintainer wants where the cost of the outermost edge is real, and the Harness cannot be established while that Gate is pending.
- **Relax the adoption criteria for the e2e Gate:** rejected because adoption criteria specialize a Contract and never relax it, and a relaxation recorded per project would leave the Contract's own obligation unstated for every other project.
- **Prescribe structural rules for the in-process route, such as a required entry function, a shipped composition root, or where test doubles sit:** rejected by the maintainer as too restrictive; each project decides how its scenarios enter its deliverable.

## Decision

The E2E tests Gate Contract gains a second, explicit route: **In-process E2E**, where the scenarios drive the deliverable in the test's own process. It replaces exactly the Outermost edge, Built before run, and Readiness, not sleep criteria; Executable Gherkin, reaching every bounded context, the Intent, the whole Human review and the Tier hold unchanged, and Nothing passes vacuously keeps its "no scenarios" and "undefined or pending step" cases while dropping "an artifact that failed to start". The maintainer chooses the variant on either starting path with a stated reason, and the agent never chooses it alone. An ADR in the target repository records the reason, the criteria replaced, the residual risks and how each is covered or explicitly accepted, and where the scenarios enter and what test doubles replace - as a description, never a condition of adoption.

Because the variant lives inside the Contract, the rule that adoption criteria never relax a Contract stands, the greenfield path reaches the variant too, and a Gate meeting it with its ADR and a Gate Proof is adopted and counts toward the Gate Floor. The Gate Proof for that route introduces its violation in production code, in behavior only the scenarios observe. The Gate Proof record row and the final report name the variant and point at the ADR. The skill keeps recommending the outermost edge and offers the variant in the stack and adoption interviews only when the user asks for it or when the research or the inventory shows that driving the built artifact offline is expensive. [GATE-CONTRACTS.md](../../skills/bootstrap-harness/GATE-CONTRACTS.md#in-process-e2e) holds the route.

## Consequences

A regression e2e portfolio meets its Gate Contract by either route, so the consequence in [ADR 0006](0006-progressive-harness-adoption.md) that it must meet its Gate Contract holds for a level that drives the built artifact at its outermost edge and for one that uses the variant with its ADR; that ADR is marked partially superseded for that sentence only.

The choice is invisible in the skill's own text once a project takes it, so the Gate Proof record and the final report must make it visible; adoption therefore never hides a departure the project recorded.

This changes a Gate Contract obligation, so per [AGENTS.md](../../AGENTS.md) `bootstrap-harness` is not ready for use again until an acceptance run of each starting path follows the new text.
