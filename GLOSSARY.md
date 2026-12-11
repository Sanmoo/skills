# Engineering Harness

The vocabulary for establishing an engineering Harness — the agent-oriented documents and deterministic checks that constrain every change to a codebase — on day zero of a greenfield project or through an approved adoption plan in an existing application, independent of technology stack.

## Language

**Harness**:
The complete set of Guides and Gates that constrains every change to a codebase, whether made by an agent or a human.
_Avoid_: Guardrails, scaffold

**Starting path**:
The path selected by inspecting the repository: **greenfield** or **existing application**. The greenfield path establishes the Harness from day zero; the adoption path reconciles it with an existing application.
_Avoid_: Repository type

**Greenfield**:
A repository with no application source code, no tests of application behavior, and no delivered behavior yet. The greenfield path establishes the Harness from day zero.
_Avoid_: New project, empty project

**Existing application**:
A repository that already contains application source, tests, delivered behavior, or application-specific tooling; the adoption path reconciles a Harness with it instead of generating a replacement. A repository with only tooling config and no application source, tests, or delivered behavior is greenfield.
_Avoid_: Brownfield, legacy application

**Legacy debt**:
The existing violations of the Gate Contracts an application already carries when adoption begins. Adoption records each one it accepts as a tolerated finding instead of requiring it to be fixed before establishment.
_Avoid_: Technical debt, Debt backlog

**Inventory**:
The lightweight, factual survey of an existing application made before any change. It records what the environment answers instead of asking, and leaves expensive analysis to later stages; the skill's inventory step lists what it covers.
_Avoid_: Functional audit, application assessment

**Observed behavior**:
The behavior an existing application exhibits today. It is the adoption path's regression contract: regression tests pin it down, and characterizing it is not an audit of its business correctness.
_Avoid_: Actual behavior, Runtime behavior

**Regression test**:
A test that records behavior the existing application already exhibits, including behavior that looks surprising but is stable, so a change that alters it fails instead of passing unnoticed. It characterizes what the application does today and is not an audit of whether that behavior is right.
_Avoid_: Characterization test, Golden test

**Establishment spec**:
The parent issue in the target repository's issue tracker that holds the run: the confirmed interview answers in its body, the adoption plan as its body on the adoption path, and one sub-issue per stage on the adoption path or per phase on the greenfield path. Each sub-issue closes with a comment that states its completion, its body changes only by approved amendment, and the comment that closes the spec is the final report, written only once the Harness is established.
_Avoid_: Harness plan, bootstrap plan

**Process record**:
A record of how a Harness was established rather than of the project: the Establishment spec and its sub-issues, and what a run reports about the skill. No process record is versioned in the target repository, and where the maintainer declined a tracker, a run keeps every one in a single disposable folder outside the repository that it removes when it writes the final report. An acceptance run of the skill is the one committed record: it stays under `docs/acceptance-runs/` in the skill's repository, because it is evidence about the skill's text rather than about a project's Harness.
_Avoid_: Process log, setup documentation

**Interview answers**:
The confirmed answers to the domain, stack, or adoption interview, numbered as the interview asks them and recorded in the Establishment spec's body, so the run can be repeated and reviewed. They are a decision record, not a Guide or current policy.
_Avoid_: Questionnaire, survey responses

**Adoption plan**:
The staged, prioritized proposal for establishing the Harness in an existing application, drafted as the body of the Establishment spec. The maintainer approves it there before anything in the application, its tests, or its tooling changes, and an approved amendment is an edit of that body with a comment that approves it. It is a stage record - the approved stages, their adoption criteria, and their decisions - and executing it adopts Gates stage by stage.
_Avoid_: Migration plan, rewrite plan

**Adoption criteria**:
The scope, cadence, and specific tolerated findings the maintainer approves for a Gate during adoption. They specialize the Gate Contract for this application and never replace or weaken it; a Gate that does not run under them, or that passes vacuously, is not adopted.
_Avoid_: Adoption rules, gate policy

**Tolerated finding**:
A specific violation the adoption criteria accept, recorded in its Gate's tolerance policy with its finding identity and matched one to one with a reported finding.
_Avoid_: Waiver, Allowlist entry

**Finding identity**:
The Gate, rule, location, and measured value or severity that identify one reported finding, so a Gate can match it to exactly one tolerance entry.
_Avoid_: Tolerance key, Suppression key

**Tolerance policy**:
The versioned Gate config that records tolerated findings, each entry recording one tolerated finding. It changes only by a reviewed change, no run regenerates it, and an entry the Gate no longer reports in the scope its run analyzed fails until that change updates it.
_Avoid_: Baseline snapshot, Suppression list

**Localized decision**:
The decision, limited to one observed behavior, that exceptionally strong evidence of an obvious error opens for the maintainer during adoption: fix it as its own reviewed change, or record the behavior as intended. It never corrects automatically, never stops unrelated adoption, and adds no owner or expiry.
_Avoid_: Risk acceptance, Bug triage

**Guide**:
An agent-oriented document in the Harness that steers a change before it is made, holding only what the code cannot express. The code, including the Gates, is always the source of truth; a Guide points to it rather than restating it.
_Avoid_: Guideline, instruction file

**Gate**:
A deterministic, executable check in the Harness that passes or fails a change after it is made.
_Avoid_: Quality gateway, sensor, guardrail

**Gate Contract**:
The stack-agnostic statement of a Gate's intent and acceptance criteria, which any stack must satisfy.
_Avoid_: Gate spec

**Gate Floor**:
The set of Gates every Harness must include before it counts as established, regardless of stack or subdomain. A greenfield project has the whole set from day zero; an existing application can adopt it progressively.
_Avoid_: Minimum gates, baseline gates

**Gate state**:
The honest classification of every Gate: **adopted**, **pending**, or **blocked**. [GATE-CONTRACTS.md](skills/bootstrap-harness/GATE-CONTRACTS.md) holds the test for each; a pending or blocked Gate is not adopted, and neither is a Gate that passes vacuously.
_Avoid_: Gate status, gate maturity

**Gate Proof**:
The repeatable, attributable violation that shows a Gate turns the appropriate Entry Point red. It is required before that Gate counts as adopted, and its violation lies outside any tolerated finding the Gate's adoption criteria accept (the greenfield path accepts none).
_Avoid_: Smoke test

**Counter-proof**:
A deliberate violation the Gate Proof attribution must refuse, run like a Gate Proof and outside both Entry Points; it fails if the attribution records a proof.
_Avoid_: False proof, Negative test

**Gate Proof record**:
The comment that closes the sub-issue of a stage on the adoption path, or of phase 7 on the greenfield path: one row per Gate, recording its proof and outcome for that run so the proof can be repeated and its result inspected, together with any counter-proofs that run exercised and the outcome of the E2E executor's verification. It is history about that run, not current certification, and it is not the raw report the run writes.
_Avoid_: Proof log, evidence file

**In-process E2E**:
The E2E tests Gate Contract's variant in which the scenarios drive the deliverable in the test's own process instead of the built artifact through its outermost edge. A maintainer approves it, and an ADR in the project records the departure and its residual risks.
_Avoid_: Behavioral tests, component tests, E2E (behavioral)

**Established Harness**:
The state in which every Gate in the Gate Floor is adopted: each runs under its approved scope and cadence (the day-zero defaults on the greenfield path, the adoption criteria on the adoption path), enforces its Contract under those criteria, and its Gate Proof turns the appropriate Entry Point red because of it. Tolerated findings the adoption criteria accept do not prevent establishment.
_Avoid_: Complete harness, certified harness

**Entry Point**:
A single command that runs Gates, in two tiers: the full Entry Point is what CI calls for a change and runs the Gates applicable to its chosen validation scope; the fast Entry Point runs the quick subset for local hooks. The full Entry Point has two modes, validation by change and integral validation, and the mode is part of its definition rather than another command. These are the only build, test or check commands a Guide may name; operational commands, such as version control, are not Gates and are not covered by this rule.
_Avoid_: Check script

**Validation by change**:
The full Entry Point's mode for a change: it selects deterministically, through versioned policy, the Gates and scopes the change affects, including the files that depend on it, and widens when a shared configuration or dependency change or an impact it cannot establish makes a reduced scope unreliable. Its green result states what it verified and is never a claim of integral verification.
_Avoid_: Incremental validation, affected-only validation

**Integral validation**:
The full Entry Point's mode that runs every Gate over its whole input, including the checks versioned policy assigns to periodic execution. It runs under the approved cadence, and its failures stay visible to the changes they cover. A Gate Proof of a Gate whose checks are all periodic runs the full Entry Point in this mode, with the declaration the [Gate Proof rules](skills/bootstrap-harness/GATE-CONTRACTS.md#rules-for-every-gate-proof) define narrowing what that Gate analyzes; that run is a proof, and it claims nothing about the whole input.
_Avoid_: Full scan, complete verification

**Selection policy**:
The versioned, executable configuration that decides which checks validation by change runs, which changes make each one apply, which scope it verifies, at which cadence it runs, what each one costs, and what the validation budget is. Equivalent changes under the same policy select the same checks over the same scopes.
_Avoid_: Impact matrix, gate selection rules

**Validation budget**:
The time the maintainer approves for validating one change, recorded in the selection policy. Required validation wider than the budget makes the result inconclusive: non-zero, with no expensive check started and the decision needed to proceed named.
_Avoid_: Time limit, CI timeout

**Periodic check**:
A check that versioned policy assigns to integral validation rather than to every change, because no reliable reduced scope exists for it, or because the reduced scope it has costs more than the validation budget once measured. Validation by change omits it and reports it with its last integral result, and the policy states the protection it gives between its executions and the residual risk in between.
_Avoid_: Nightly job, slow check

**Inconclusive result**:
A non-zero validation result stating that the validation a change requires was not run, because it exceeds the approved budget or a periodic failure's relationship to the change could not be established. It is neither a pass nor a Gate failure.
_Avoid_: Skipped check, unknown result

**Walking Skeleton**:
The smallest end-to-end slice of real code that exists only so every Gate has something to run against from day zero. The greenfield path builds one; the adoption path never does, because the existing application is what its Gates run against.
_Avoid_: Boilerplate, hello world

**Stack Example**:
A concrete, non-normative realization of the Gate Contracts for one technology stack.
_Avoid_: Reference implementation, supported stack

**Acceptance run**:
A fresh session that follows one starting path of the skill's current text from a fixed starting commit to that path's final report. Its outcome is evidence for the skill text it followed, not for a later one.
_Avoid_: Trial run, Dogfooding run
