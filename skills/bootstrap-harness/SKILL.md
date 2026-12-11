---
name: bootstrap-harness
description: Establish an engineering Harness (agent-oriented Guides plus deterministic Gates, shaped by strategic DDD) in a greenfield repository, or adopt one in an existing application, for any stack.
disable-model-invocation: true
---

# Bootstrap Harness

Establish a **Harness** in a repository: **Guides** that steer every change before it is made, and **Gates** that deterministically pass or fail it afterwards. The skill applies to any stack and has two starting paths. A greenfield repository is shaped from day zero. An existing application is adopted through a staged, approved plan that preserves what already works instead of generating a replacement, then executes that plan until every Gate in the Gate Floor is adopted or explicitly reported as pending or blocked.

One principle governs every phase: **the code is the source of truth**, Gate configuration included. A Guide holds only what code cannot express (intent and rationale, judgment rules no Gate can verify, and pointers into the code). Thresholds, context lists, and commands live in code, and Guides point at them. The glossary is the one document with authority over the code, and only over naming.

Both paths use the same [Gate Contracts](GATE-CONTRACTS.md); adoption changes a Gate's approved scope, when it runs, and how often, and records the adoption criteria under which it runs, never what the Contract requires. It also records the specific existing violations those criteria tolerate, because an existing application carries legacy debt that adoption neither hides nor has to erase.

Work the phases in order. Start a phase only when the previous one meets its completion criterion.

## 1. Select the starting path

Inspect the repository. It is **greenfield** when it holds no application source code, no tests of application behavior, and no delivered behavior. It may hold a README, license, ignore files, and editor or tooling config, including a task runner, formatter, or CI config for the project to come; tooling config alone never makes a repository an existing application. It is an **existing application** when it holds application source, tests of application behavior, delivered behavior, or application-specific tooling that operates on that existing code. If there is no application source, tests, or delivered behavior, the path is greenfield regardless of what tooling config exists.

State the selected path and the evidence for it to the user, then follow that path's phases. The greenfield path keeps its day-zero expectations. The adoption path starts with an inventory and reaches an approved plan before anything in the application, its tests, or its tooling changes.

Then find the target repository's issue tracker from its own configuration - its agent instructions, its contributing guide, and its remote - and use the tracker it already uses. When it has none, or the agent cannot write to it, ask the maintainer how to proceed instead of inventing one. When the maintainer declines a tracker, keep every process record in one disposable folder outside the repository, which the step that writes the final report removes; that choice blocks no Gate.

**Done when** the path is selected, the evidence for it has been stated, and where the run's process records will live is settled.

## The Establishment spec

The process of establishing a Harness is not part of what a newcomer reads. No process record is versioned in the target repository, and the Harness never points at a process record or at an issue, in a file or in the tracker: a record points at the Harness, and the provenance of every change to the Harness is the reviewed change that made it, which is where the link to a stage's sub-issue belongs. The rule covers `AGENTS.md`, the Guides, Gate config, tolerance policies and the selection policy; an ADR may link the issue that motivated it, provided it explains itself without the link. A reason that must outlive the run is in the repository: an ADR when the choice meets the three ADR criteria, otherwise a short comment beside the config it explains. Feedback about this skill goes to an issue in <https://github.com/Sanmoo/skills>, never into the target repository; an acceptance run of the skill keeps its record under `docs/acceptance-runs/` in that repository, as evidence for the text it followed.

The run's own trail is an **Establishment spec**: one parent issue in the target repository's issue tracker, holding the confirmed answers in its body, the adoption plan as its body on the adoption path, and one sub-issue per stage on the adoption path or per phase on the greenfield path. Where the tracker has no sub-issues, each is an issue the spec's body links to, and each names the spec at its top. Each stage and phase ends with a comment on its sub-issue that states what it completed; where its work adopts or proves Gates, the comment states their Gate states and is the Gate Proof record, one row per Gate. The sub-issue closes with that comment unless a Gate the work was to adopt stays pending or blocked. The final report is the comment that closes the Establishment spec, and the spec closes only when the Harness is established. The spec's body changes only by an approved amendment - an edit plus the comment that approves it - so it always shows the plan in force and never grows into a status log.

The executable Gate Proof file and the modes' rehearsal script stay versioned: they are what re-runs the proofs.

## Measurements on a disposable copy

Two steps take a measurement on a disposable copy of the project: A2's proposed tools and regression suite, and phase 5's whole-codebase mutation cost. A measurement repeats the suite the project already runs, so it can exhaust resources the machine shares with other work: a test stopped mid-run never reaches its cleanup, and even a suite that removes its temporary directories leaves them behind when a mutant is killed.

- **One private directory.** The measurement creates a directory for its run and points `TMPDIR` and the tools' cache directories at it.
- **Removed at the end.** It removes that directory when the run ends, whether the run passed, failed, or was stopped.
- **A time bound.** It runs under a bound. When the bound is reached, the measurement's whole process tree is stopped, and the measurement is incomplete: it is not reported as a measured cost or as a finding set, and the step that needed it records the measurement as not taken instead of using it.

The inventory's cheap checks and the modes' rehearsal, which also run on a disposable copy, are not measurements under these rules.

## Greenfield path

Phases 2 to 7 establish the Harness from day zero. They keep the day-zero expectations and never inherit an allowance granted on the adoption path.

### 2. Interview the domain

Run the domain interview in [INTERVIEW.md](INTERVIEW.md), section _Domain_, and write `GLOSSARY.md` as terms resolve. Open the Establishment spec, with one sub-issue per phase from this one to phase 7, and record every confirmed answer, numbered as in the interview, in its body, so the same project can be regenerated and reviewed.

**Done when** the user has confirmed every subdomain with its kind (core, supporting, generic), every bounded context with its subdomain, the allowed dependencies between contexts, the glossary terms of each context, the scenario language, and the initial business scenarios, and the answers are recorded in the Establishment spec's body.

### 3. Interview the stack

Read [GATE-CONTRACTS.md](GATE-CONTRACTS.md), then run the stack interview in [INTERVIEW.md](INTERVIEW.md), section _Stack_. Add the confirmed answers to the Establishment spec's body, including the tool and version chosen for every Gate.

**Done when** the user has confirmed the language and runtime, the deliverable type and its outermost edge, the infrastructure of each context, one pinned tool for every Gate Contract including the executor that runs the Gherkin scenarios, the Entry Point mechanism, the CI provider, how a change reaches the base branch, which ref integral validation checks and how that ref is kept current, the form of the evidence that the proof attribution refuses a proof, and any threshold that departs from the defaults, and the stack answers are recorded in the Establishment spec's body.

### 4. Build the Walking Skeleton

Shape the code as a modular monolith with one module per bounded context, named as in the glossary. Any other shape requires an ADR the user approved during the interviews.

In each context, build one trivial operation that a request through the outermost edge reaches. Give each context the infrastructure adapter it needs, and keep its domain model free of infrastructure and framework imports. Expose each context to others only through a public interface.

Write the first tests at every level defined in [GATE-CONTRACTS.md](GATE-CONTRACTS.md): unit tests for each context's domain model, integration tests for each adapter against real infrastructure, the delivery root's adapters included, and e2e scenarios that reach every context through the outermost edge - or, under the [In-process E2E variant](GATE-CONTRACTS.md#in-process-e2e), in the deliverable's own process.

The e2e level starts from the scenarios the domain interview approved. Write them as Gherkin feature files in the confirmed scenario language, then the step definitions that drive it, as the built artifact through its outermost edge or, under that variant, in the deliverable's own process. The scenarios carry the business goal, the conditions, and the observable outcome; the step definitions carry the delivery mechanics. Keep the e2e portfolio to the few full journeys the Contract asks for.

**Done when** the deliverable builds and runs, and the approved e2e scenarios reach every context and pass against the built artifact or, under the [In-process E2E variant](GATE-CONTRACTS.md#in-process-e2e), in process.

### 5. Wire the Gates

Implement every Gate in [GATE-CONTRACTS.md](GATE-CONTRACTS.md) with the tools confirmed in phase 3, versions pinned and thresholds in versioned config. Expose them through the two Entry Points: the fast one runs the Gates marked fast, and the full one has the two [modes](GATE-CONTRACTS.md#execution-modes), validation by change and integral validation. Make CI call the full Entry Point in its change mode and nothing else, make the pre-commit hook call the fast one, and make the approved cadence call integral validation on the ref the stack interview recorded, kept current as that answer states. Make the CI checkout give each Gate what it measures: the history a history scan covers, and a base branch the changed-set comparison can resolve.

Put the [selection policy](GATE-CONTRACTS.md#execution-modes) in versioned code: every check with its tier, the changes that make it apply, the scope it verifies, its cadence, and its estimated cost, plus the validation budget agreed in the interview. Selection must include the files that depend on a change, and must widen on a shared configuration or dependency change and on any impact it cannot establish; required validation wider than the budget exits non-zero and inconclusive without starting an expensive check. Report executed checks and their scopes, non-applicable checks, periodic checks with their last integral result, failures and inconclusive outcomes distinctly.

Measure the whole-codebase mutation cost on the Walking Skeleton, as the Mutation Contract states and under [Measurements on a disposable copy](#measurements-on-a-disposable-copy), and have the user confirm or revise the provisional cadence the stack interview approved before relying on it.

Rehearse the modes on a disposable copy of the project with a controlled budget fixture, and keep the rehearsal executable and out of both Entry Points: a violation in an affected dependent is caught rather than listed, by a selection that did not widen, so a selector that always widens cannot pass the rehearsal; a shared configuration change widens the selection, a required validation beyond the budget is inconclusive and starts nothing, and integral validation runs a check validation by change only reported. Keep the rehearsal's transcript uncommitted; commit the script that reproduces it.

When wiring the e2e Gate, carry the executor verification the [E2E Contract](GATE-CONTRACTS.md#e2e-tests) requires - under the [In-process E2E variant](GATE-CONTRACTS.md#in-process-e2e) the last of its cases does not apply, and the other two still do - and the evidence the [Gate Proof rules](GATE-CONTRACTS.md#rules-for-every-gate-proof) require that the attribution refuses a proof, in the form the stack interview chose. Each Contract states what its evidence must show; a configuration that behaves otherwise does not satisfy it.

**Done when** every Gate Contract has a Gate, both modes of the full Entry Point run, the whole-codebase mutation cost has been measured and the user has confirmed the periodic cadence against it, the modes have been rehearsed on a disposable copy, and the full Entry Point is green except for the Guide pointers Gate, which has no Guides to point from until phase 6 writes them.

### 6. Write the Guides

Write the Guides as described in [GUIDES.md](GUIDES.md).

**Done when** every file in the GUIDES.md inventory exists and the full Entry Point, including the Guide pointer Gate, is green.

### 7. Prove every Gate

Run a **Gate Proof** for each Gate, one at a time: run the Entry Point of its tier over the tree without the violation, introduce the smallest violation that Gate exists to catch, run that Entry Point again with only that violation present, confirm it goes red _because of that Gate_, then revert the violation before the next proof. A proof needs a green baseline: the run without the violation uses the same Entry Point, mode and declared scope, and a red or inconclusive one stops the proof, is recorded as *baseline red* with the failing Gate, and leaves the Gate pending instead of proved. A full-tier proof runs the full Entry Point in its validation-by-change mode, so the violation must be selected by the affected scope for the red result to be attributable to the Gate under proof. The proof of a Gate whose checks are all periodic runs the full Entry Point in its integral mode instead, because validation by change never runs that Gate, with its declaration narrowing what the Gate analyzes to the smallest set of eligible files the violation needs: that run is a proof, and it claims nothing about the whole input. One violation per run is what makes the result attributable: the Entry Point stops at the first Gate that fails, so several violations in one tree would leave several Gates red and no run could say which Gate caught which. GATE-CONTRACTS.md suggests a violation for each Gate. Keep the violations in an executable proof file so the proofs can be repeated, and keep that file out of both Entry Points. Record the result in the comment that closes this phase's sub-issue: one row per Gate with its tier and Entry Point, the mode it ran in and the commit it ran against, tool and version, the violation, the outcome, and the failing Gate - for the e2e Gate under the In-process E2E variant, the variant and the ADR that records it - and, for a changed-set Gate, both the files its proof declared and the files actually analyzed, so the setup is disclosed and checkable beside the violation. That comment is the Gate Proof record, so beside the rows it also holds the E2E executor's verification with its outcome and, where the stack interview chose counter-proofs, each counter-proof the run exercised. A Gate with no proof yet, because the user deferred it, the environment blocks it, or it is still unproven, keeps its row with its [Gate state](GATE-CONTRACTS.md#gate-states), pending or blocked, and the reason, instead of having no row; it is not adopted and the Harness is not established while it stays that way.

A changed-set Gate may have no eligible input on the branch that carries its proof, and then no red result is possible. The Gate Proof rules in GATE-CONTRACTS.md state what such a proof owes; a stack's proof definitions and the Gate's own selection are where they are enforced. Because that setup only reaches the inputs, ordinary changed-set discovery keeps its own behavior and is verified separately.

**Done when** every Gate has been seen red for its own reason, the comment that closes this phase's sub-issue records each result together with the E2E executor's verification and the counter-proofs where that is the chosen form, the full Entry Point is green on the final tree, every recorded proof ran against that tree's commit - a tree that changed after a proof needs that proof run again - no process record is versioned in the repository, and nothing in the Harness points at the tracker or at a process record.

## Adoption path

The adoption path reconciles a Harness with an application that already exists. It does not build a replacement Walking Skeleton, restructure the application, rename its domain, reformat it outside an approved stage, or replace working tools: the existing application is what the Gates run against. It changes nothing in the application, its tests, or its tooling before the maintainer approves the plan. Its steps are numbered A1 to A5 so the greenfield phases 2 to 7 keep their numbers.

The application carries legacy debt. Adoption records each violation the maintainer accepts as a tolerated finding in its Gate's tolerance policy, and no run regenerates that policy; [GATE-CONTRACTS.md](GATE-CONTRACTS.md#tolerated-findings) holds what such an entry must name, when it fails, how a reviewed change tightens it, and the explicit human decision a security finding needs. [Its observed-behavior rules](GATE-CONTRACTS.md#observed-behavior) hold how regression tests, failing suites, missing evidence and localized decisions are handled. The inventory, the confirmed answers, the plan, and each stage's record live in the Establishment spec, outside the application tree, so establishing the Harness leaves nothing behind in the application.

### A1. Inventory the existing application

Survey what the repository and environment already answer:

- the deliverable and its outermost edge;
- domain evidence: glossary, Guides, ADRs, module names, test names, feature files, and the language they use;
- candidate bounded contexts, their subdomain kind, and the workflows the application already exercises;
- boundaries and allowed dependencies, both declared and observed, and every mismatch between them;
- existing tools and checks, with their versions and the config that holds their limits, and each config's exclusions and scopes read against the [Rules for every Gate](GATE-CONTRACTS.md#rules-for-every-gate): an exclusion that hides a first-party target or a third-party rule target is a gap, because a check that cannot see a target passes vacuously for it;
- the findings those checks already report, and any existing report or CI history that holds them, by Gate, rule, location, and measured value or severity, as candidates for tolerated findings;
- failing tests and missing tools already visible in the tree or CI history, with what a bounded investigation would need;
- existing Gate Proofs and proof tooling, if any, and whether they are repeatable and still attribute a red Entry Point to the Gate under proof;
- tests by level, and what they demonstrably cover;
- the fast and full Entry Points, what each runs, and what CI calls;
- obvious gaps: a Gate Contract with no check, a check that cannot run or passes vacuously, an Entry Point or CI arrangement that does not satisfy its Contract, and the environment prerequisites a Gate needs, including whether the deliverable as built can be driven through its outermost edge offline and what each context needs to run there (assets, credentials, authorizations);
- the domain's own use of the skill's terms (Harness, Gate, Guide, Entry Point) and any recorded decision about the shape of its vocabulary, such as a rule against a global glossary.

Keep the inventory lightweight and factual. Read manifests, lockfiles, source layout, docs, test config, Entry Points, and CI config; the existing cheap checks (type checker, linter, boundary checker) may run on a disposable copy to state what they report today. Do not run the expensive analyses (the full test suite, mutation, vulnerability scans) or ask the maintainer for facts the environment can answer. Record an obvious gap for the plan and stage any deep measurement later. Distinguish what you observed from what you inferred, and mark every inference for confirmation. Record the inventory outside the application - in the Establishment spec once A3 opens it, and in a working location until then - with the evidence for each fact.

**Done when** the inventory covers every item above, points at the evidence for each fact, names what it could not establish, and is recorded outside the application.

### A2. Confirm the inventory and adoption decisions

Run the interview in [INTERVIEW.md](INTERVIEW.md), section _Adoption_. Present the discovered facts; the maintainer confirms or corrects them and decides the domain classifications, boundaries to preserve, regression priorities, tools to retain or replace, stages, budgets, and cadence, and the adoption criteria for every Gate the plan will adopt: its scope, cadence, and any specific existing findings the maintainer accepts as [tolerated findings](GATE-CONTRACTS.md#tolerated-findings). The interview also settles the form of the evidence that the proof attribution refuses a proof: keep the existing tests of the attribution, which is the recommendation, or use counter-proofs when the maintainer rejects tests of the Harness as tests of the tool and not the product. A failing suite stays pending until the investigation and any approved expectation update [GATE-CONTRACTS.md](GATE-CONTRACTS.md#observed-behavior) describes are complete, within the budget the interview agrees. Adoption criteria specialize the Contract and never relax it. Do not decide any of these unilaterally and do not invent a domain model where the application already has one.

Tolerated findings are named at their finding identity, so a Gate whose tool does not exist yet has nothing to name. With the maintainer's consent, run the proposed tools on a disposable copy outside the application, so the plan names the findings each Gate would tolerate. On that copy, check every proposed or retained tool against the pinned compiler and runtime before trusting what it measures: its peer and engine ranges must admit them, and any compiler API it reads must be one the pinned compiler major still provides. A tool that does not fit fails there as a measurement rather than as a finding, so it takes the replacement route the _Adoption_ interview states - its reason, compatibility cost and migration work, made only after the maintainer's approval - and needs no record of its own: the replacement, recorded with the confirmed answers, carries the incompatibility. Run the regression suite there once too, so the plan knows whether it is already red. Both runs follow [Measurements on a disposable copy](#measurements-on-a-disposable-copy). Record each measurement's exact scope: a scanner's default may cover more than intended. A Gate left unmeasured stays pending, and its stage amends the plan with its findings.

Keep the confirmed answers and the inventory's evidence outside the application until the plan is approved; the tracker is outside the application tree, so A3 records them in the Establishment spec without changing the application.

**Done when** the maintainer has confirmed the inventory, the domain understanding, the boundaries, the existing checks and tools to retain or replace, the regression priorities, the scope, budget, and cadence of every planned stage, and the adoption criteria and tolerated findings of every Gate the plan will adopt, each measured or marked unmeasured, the form of the evidence about the proof attribution, and the answers are recorded outside the application.

### A3. Write the adoption plan and obtain approval

Open the Establishment spec and draft the plan as its body, recording the confirmed answers under _Adoption_ and the inventory's evidence with it. Make it staged and prioritized: order stages by the protection they buy, not by tool convenience. Each stage names its scope, the Gate Contracts it realizes, the Gates it expects to adopt, the adoption criteria under which each will be adopted, the specific tolerated findings each accepts at their recorded finding identity, the reviewed-change rule that tightens them when debt is removed, the Gate Proof each adopted Gate will carry, the Guides it writes or reconciles, the tests and tooling changes it proposes, its validation budget and cadence, and what remains pending or blocked. A stage that adopts Mutation is measured before the plan is approved, and it budgets for writing the tests the first measurement shows missing: the number of tests and the effort to write them come from that measurement, never from an estimate made before it. For each aggregate Gate whose stage tolerates findings, the plan states the undetected units the Gate allows with the tolerated findings and without them, so the maintainer approves the widened allowance with its number. Record every Gate's current [Gate state](GATE-CONTRACTS.md#gate-states) as adopted, pending, or blocked; a tool that exists in the tree is not an adopted Gate. When the Format Gate needs the tree reformatted, the reformat is a stage of its own, approved as such. It is a formatting-only commit, recorded where version control can skip it in blame. It comes before line-based finding identities are recorded. The tests that assert the shape of source text are identified first, because their expectation update needs the approval the [observed-behavior rules](GATE-CONTRACTS.md#observed-behavior) require. The plan names the tolerated findings at approval; it does not become the tolerance policy, which is the Gate's versioned config. Once a stage records them in the policy, that policy is the only current list; the plan keeps the approval-time expectation and points at it.

Present the plan to the maintainer and obtain approval before anything in the application, its tests, or its tooling changes. Approval is an explicit act of the maintainer on the spec, and the comment that approves it is the record; drafting and approving touch neither the application nor its tests or tooling.

After approval, create one sub-issue per approved stage. An approved amendment is an edit of the spec's body with a comment that approves it, so the body always shows the plan in force and the comments show how it changed. Approval adopts no Gate by itself.

**Done when** the maintainer has approved the plan on the Establishment spec, the confirmed answers and the inventory's evidence are in its body under _Adoption_, one sub-issue exists per approved stage, and nothing in the application, its tests, or its tooling has changed.

### A4. Execute the approved plan stage by stage

Execute the plan one stage at a time and change only what the approved stage names. Reconcile rather than replace: retain a tool or check that satisfies its Contract under the agreed adoption criteria, and propose a replacement with its reason, compatibility cost, and migration work before making it; a replacement happens only with the maintainer's approval. Do not generate a Walking Skeleton: the existing application, its tests, and its tooling are what the Gates run against.

Each stage adopts its Gates under the adoption criteria the maintainer approved. For every Gate the stage adopts, run a Gate Proof as phase 7 describes, under those criteria: the single deliberate violation must be one the Gate rejects and must lie outside any tolerated finding. Keep the proof executable and repeatable, out of both Entry Points, so anyone can re-run it. Record the Gate Proof and its outcome in the comment that closes the stage's sub-issue, with the row phase 7 records; a raw run report is evidence of that run and does not stand in for the record. A stage that adopts the E2E Gate also carries the executor verification its [Contract](GATE-CONTRACTS.md#e2e-tests) requires and records its outcome there, and a stage whose interview chose counter-proofs runs them and records each one beside the rows. The row names the mode the proof ran in and the commit it ran against, and a tree that changes after a proof needs that proof run again before it is reported.

A Gate is adopted only when it meets the [adopted Gate state](GATE-CONTRACTS.md#gate-states) under the approved scope and cadence. A Gate that does not run, cannot fail, selects no meaningful input, passes vacuously, or is not yet in scope stays pending, or blocked when something outside the stage prevents it. Neither a configured Gate nor a green run under another scope is adoption.

A stage that wires the full Entry Point's [modes](GATE-CONTRACTS.md#execution-modes) records the selection policy, the approved validation budget and the periodic checks it adds, and rehearses the modes on a disposable copy before reporting them, as phase 5 describes. A stage never claims the whole application was verified from a scoped green result.

End each stage by writing the comment that states its completion, its Gate states, and its Gate Proof rows, and by reporting the same to the maintainer: what the stage changed, which Gates it adopted, which remain pending or blocked and why, and where each proof is recorded. A stage may complete with pending or blocked Gates; its record and report say so instead of hiding them, and it closes its sub-issue only when no Gate it was to adopt stays pending or blocked - otherwise the sub-issue stays open until a later approved stage adopts that Gate, so the tracker shows which Gate is not adopted. A later approved stage may adopt a Gate an earlier stage left pending only by running it under its approved criteria and proving it; no stage inherits adoption from another. A stage never edits the spec's body: an amendment it needs is approved as the plan was.

Record each tolerated finding the stage accepts in the Gate's tolerance policy, with its finding identity, as part of the stage's reviewed change, and change no entry outside one: no run regenerates that policy. An entry for legacy debt the plan did not name amends the adoption criteria, approved as the plan was. The tolerance rules themselves - how a finding is identified, when it fails, how a reviewed change tightens an entry, and the explicit human decision a security finding needs - are the ones [GATE-CONTRACTS.md](GATE-CONTRACTS.md#tolerated-findings) states.

Where the approved stage names a workflow whose behavior no test pins down, write the regression test that records what it does today before changing that behavior. A workflow the stage does not name is staged for a later approved stage, not changed now. The test records the behavior, not the business rule: it does not audit whether the behavior is right, and only exceptionally strong evidence of an obvious error opens a localized decision for the maintainer, as [GATE-CONTRACTS.md](GATE-CONTRACTS.md#observed-behavior) defines it. A failing suite is investigated within the stage's budget as [GATE-CONTRACTS.md](GATE-CONTRACTS.md#observed-behavior) states, and a missing test or an unavailable tool leaves its Gate pending or blocked.

**Done when** every approved stage has been executed or explicitly reported as pending or blocked, its sub-issue is closed or left open only for the Gates a later stage will adopt, its completion and Gate states are recorded there with the Gate Proof rows, every Gate the plan adopted has its repeatable Gate Proof recorded against the final tree's commit, its tolerated findings, if any, are recorded in the Gate's tolerance policy, and the regression tests the stage proposed are in place or their absence is recorded as a pending Gate.

### A5. Complete and report establishment

Close the Establishment spec with the final report, and only once the Harness is established. Report every Gate in the Gate Floor with its [Gate state](GATE-CONTRACTS.md#gate-states): adopted, pending, or blocked, together with the evidence or blocker for each, naming the [In-process E2E variant](GATE-CONTRACTS.md#in-process-e2e) and its ADR for an e2e Gate that uses one. Name the tools and checks retained and every replacement made with its approval and reason, the Guides reconciled, the Gate Proofs recorded with the executor's verification and, where that is the chosen form, the counter-proofs, each recorded proof naming the commit it ran against, the tolerated findings each Gate accepts with their finding identity, and every localized decision taken during adoption. State the validation budget, every check assigned to periodic execution with its cadence, the protection each gives between executions and the residual risk in between, and the result of the modes' rehearsal.

State explicitly whether the Harness counts as established, which [GATE-CONTRACTS.md](GATE-CONTRACTS.md#establishment) defines as every Gate in the Gate Floor being adopted. Establishment does not require eliminating legacy debt or meeting every greenfield default threshold; tolerated findings the adoption criteria accept do not prevent it. A pending or blocked Gate does prevent it, and the report names which Gate and why. A final full Entry Point that is red for a finding the adoption criteria do not accept is not establishment: the report names that Gate.

**Done when** every Gate has one of the three states with its evidence or blocker, the establishment statement is explicit, the retained and replaced tools are reported, the tolerated findings and localized decisions are reported, the full Entry Point has been run on the final tree with its result reported, every recorded proof names the commit the final tree holds or has been run again against it, no process record is versioned in the target repository, and nothing in the Harness points at the tracker or at a process record.

## Gate states and blockers

The [Gate states](GATE-CONTRACTS.md#gate-states) are **adopted**, **pending**, and **blocked**. [GATE-CONTRACTS.md](GATE-CONTRACTS.md) holds their rules; every report and claim uses one of them.

On the greenfield path, every Gate in the Gate Floor runs before the Harness counts as established. When the environment cannot run one, stop at that phase and report the blocker and what the user must provide. Blockers include a missing container runtime, no network for the vulnerability database, and a host binary a Gate shells out to; check what each tool needs before starting phase 7. The run resumes from that phase once the blocker is cleared.

On the adoption path, record a Gate the environment cannot run as blocked in the inventory and the plan, with what the maintainer must provide. It stays out of the adopted count and the Harness cannot be established while it is blocked. A Gate that runs but whose green result does not exercise its Contract - an empty selection, a skipped suite, a check that cannot fail - passes vacuously and stays pending. A Gate whose suite fails or whose test is missing is pending, and a tool the environment cannot run is blocked; the [observed-behavior rules](GATE-CONTRACTS.md#observed-behavior) state how a failing suite is treated.

## Final report

The final report is a message to the maintainer, not a file: it is the comment that closes the Establishment spec, and the spec closes only when the Harness is established. Write it once the path's last phase meets its **Done when**, and state in it that no process record is versioned in the target repository and that nothing in the Harness points at the tracker or at a process record. Where the maintainer declined a tracker, the final report goes in the disposable folder, and writing it removes the folder.

On the greenfield path, report to the user:

- the subdomains and bounded contexts;
- a table of Gate, tool and version, tier, Gate Proof result, and Gate state: adopted when the Gate actually ran under the Entry Points' scope and cadence and its proof turned red because of it, otherwise pending or blocked, with the e2e Gate's row naming its In-process E2E variant and its ADR when it uses one;
- the E2E executor's verification with its outcome and, where counter-proofs are the chosen form, each counter-proof the run exercised, which complete the Gate Proof record;
- the ADRs written;
- any blocker that remains.

On the adoption path, report the selected path, the confirmed inventory, the approved plan and its stage order, the state of every Gate in the Gate Floor with the evidence or blocker for each, the tolerated findings each Gate accepts and every localized decision, the tools and checks retained or replaced with the approval and reason, and an explicit statement of whether the Harness is established. Do not report a Gate as adopted unless it meets the [adopted Gate state](GATE-CONTRACTS.md#gate-states), and do not call the Harness established while any Gate in the Gate Floor is pending or blocked.

## Stack Examples

Non-normative realizations of the Gate Contracts for specific stacks live in <https://github.com/Sanmoo/skills/tree/main/examples>. When one matches the chosen stack, consult it for how a Gate looks when done well. The Gate Contracts remain the authority. An example's Gherkin executor and scenario language are realizations for its stack, never rules for another: a universal obligation comes only from a Gate Contract. Each Stack Example names the compiler major it was built against, because that major decides which tools can do a Gate's job there: a tool that reads a compiler API the example's major does not provide does not fit it, however well maintained it is. The TypeScript example names its own, TypeScript 5, in [its documentation](../../examples/typescript/AGENTS.md).

The TypeScript example's own 2026-11-29 greenfield acceptance run records its [interview answers](../../docs/acceptance-runs/2026-11-29-greenfield-typescript/INTERVIEW-ANSWERS.md), its [Gate Proofs](../../docs/acceptance-runs/2026-11-29-greenfield-typescript/GATE-PROOFS.md), and [what generating it exposed in this skill](../../docs/acceptance-runs/2026-11-29-greenfield-typescript/SKILL-FEEDBACK.md) under `docs/acceptance-runs/`, not in the example, as the process records of a run are kept.
