# Guides

A Guide steers a change before it is made. Because the code is the source of truth, a Guide holds exactly three kinds of content:

1. **Intent**: why a rule or structure exists, and which alternatives were rejected.
2. **Judgment**: rules a reviewer applies that no Gate can verify, such as "prefer one deep module over several shallow ones".
3. **Pointers**: relative links to the code or config that holds the facts.

Everything else lives in code, and the Guide links to it. A Guide never lists the individual checks or their commands: the selection policy holds which checks exist, what makes each one apply, the scope it verifies, its cadence and its cost, and the Guide points at it.

| Content | Where it lives |
|---|---|
| Thresholds and limits | the config file of the Gate that enforces them |
| Tolerated findings | the Gate's tolerance policy, a versioned config file |
| The list of bounded contexts and their allowed dependencies | the module structure and the context boundaries Gate config |
| Formatting and lint rules | the formatter and linter config |
| Commands | the Entry Point definitions; Guides name only the two Entry Points and the full Entry Point's modes, never the individual checks |
| Which checks run, over which scope, at which cadence, under which budget | the versioned selection policy |
| Tool versions | the lockfile and the version manager file |

Write each line as the behavior you want ("name types after glossary terms"), and keep only lines that change what an agent would do by default.

## Two starting paths

A greenfield project creates the inventory below from scratch.

An existing application reconciles the documents it already has with the same inventory. Inventory the existing Guides, map each one to the inventory, and keep a Guide that already satisfies the three content rules. The adoption plan names, stage by stage, which missing Guides are created and which existing ones are amended, merged, or retired; none of that happens before the maintainer approves the plan. A stage executes only the Guide changes it names, and a Guide that already satisfies the inventory is left as it is. Do not create a parallel documentation set, and do not restate current thresholds, tool inventories, or commands merely to avoid touching an existing document later. Write and reconcile the Guides in the language the existing Guides use; identifiers keep the code's language. Where the domain already uses one of the skill's terms, the Guides qualify the skill's term, as the Adoption interview's domain question settles it.

An adopted Harness ends with the same inventory as a greenfield one. The difference is the route: existing documents are the starting material, and changing one is a planned, approved change like any other.

An existing application also carries legacy debt. That debt is recorded as tolerated findings in each Gate's tolerance policy, never a parallel document; a stage records them there as part of its reviewed change, and a Guide points at that config instead of listing them.

A plan, its stages, and their completion records are not Guides and are not part of this inventory. They live in the Establishment spec, as the section below states.

### Records and reports that are not Guides

No process record is a file in the target repository. The confirmed interview answers, the inventory's evidence, the plan in force, each stage's completion and Gate states, the Gate Proof record, and the final report live in the Establishment spec in the target repository's issue tracker; a run's feedback about this skill goes to an issue in `Sanmoo/skills`. They are decision and run history, not Guides or sources of current policy, and changing one never changes a rule the code enforces.

A record points at the Harness, and the Harness never points back. No Guide, `AGENTS.md`, Gate config, tolerance policy, or selection policy cites a process record or an issue, so retiring the process breaks nothing a newcomer reads; the provenance of a change to the Harness is the reviewed change that made it. An ADR is the exception: it may link the issue that motivated it, provided it explains itself without the link. A reason that must outlive the run belongs in the repository: an ADR when the choice meets the three ADR criteria, otherwise a short comment beside the config it explains.

The tolerance policy is not a record at all: it is Gate configuration and part of the code, so it lives in the Gate's config and changes only by a reviewed change.

What outlives a run is the executable Gate configuration, the executable proof file that reproduces each Gate Proof, and the modes' rehearsal script, because they re-run the proofs. The final report is a message to the maintainer, written as the comment that closes the Establishment spec: it states every Gate's state, the evidence or blocker, and whether the Harness is established, and it becomes no durable document beside the inventory.

## Inventory

Create exactly these Guides in the target repository.

### `AGENTS.md`

The index every agent reads first, with `CLAUDE.md` as a symlink to it. Keep it short:

- one sentence on what the system is;
- the full and fast Entry Points, the full Entry Point's two modes and what a green result in each does and does not cover, and the rule that a change is done only when the full Entry Point is green in its change mode;
- the rule that the code is the source of truth: when a Guide and the code disagree, the code wins and the Guide gets fixed, except for naming, where `GLOSSARY.md` wins and the code gets fixed;
- a link to `GLOSSARY.md`, to each Guide, and to `docs/adr/`, each with one line on when to read it.

### `GLOSSARY.md`

Written during the domain interview, in the format given in [INTERVIEW.md](INTERVIEW.md).

### `docs/guides/architecture.md`

- Intent: why a modular monolith with one module per bounded context, and why boundaries are enforced rather than trusted.
- Judgment: how to decide whether a new concept belongs in an existing context or justifies a new one; when to open an ADR.
- Pointers: the context boundaries Gate config (the context map), the dependency rule Gate config, the core-context threshold config.

### `docs/guides/coding-standards.md`

- Judgment only: the rules lint cannot express (naming from the glossary, deep modules behind small interfaces, where a new piece of code belongs within a context).
- Pointers: the formatter, linter, and static metrics config.

### `docs/guides/testing-strategy.md`

- Intent: the definition of each test level (unit, integration, e2e), as in [GATE-CONTRACTS.md](GATE-CONTRACTS.md), stated for this project's stack and edge, including the scenario language the domain interview confirmed. When the project runs the e2e level under the [In-process E2E variant](GATE-CONTRACTS.md#in-process-e2e), the Guide states that route and points at the ADR that records it, so a later change never mistakes the level for one that drives the built artifact at its outermost edge.
- Judgment: which level a new behavior is tested at; test doubles only for third-party systems at the boundary; which candidate behavior deserves a place in the e2e portfolio rather than another integration case; that a behavior already present is pinned by a regression test before it changes, and that such a test records observed behavior rather than auditing its correctness; and that the scenario approval the Contract requires precedes its step definitions.
- Pointers: where each level's tests live, the e2e feature files with their step definitions, the executor config, the mutation config with its thresholds.

### `docs/adr/`

One file per decision, numbered `0001-<slug>.md`, `0002-<slug>.md`, and so on. Each file holds a short title and one to three sentences of context, decision, and reason; add considered options only when the rejected alternatives are worth remembering. Write an ADR only when a decision is hard to reverse, surprising without context, and the result of a real trade-off. At bootstrap, the usual candidates are a shape other than a modular monolith, a missing type checker, and a threshold departure that meets all three criteria.

An accepted ADR stays as written. When a decision changes, write a new ADR and mark the old one `Superseded by ADR-NNNN`, or `Partially superseded by ADR-NNNN: <what changes>` when only part of it changes.
