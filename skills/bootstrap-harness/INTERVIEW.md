# Interviews

The _Domain_ and _Stack_ interviews run on the greenfield path. The adoption path runs _Adoption_ instead, after the inventory, with the same discipline: the agent discovers facts, the maintainer confirms them and makes every decision.

Interviews run in **rounds**. Map the open decisions as a tree: each decision unlocks the decisions that hang off it. The **frontier** is every decision whose prerequisites are settled. Ask the whole frontier in one round, number each question, and give your recommended answer. Then wait for the user's answers, recompute the frontier, and ask the next round.

Format each question as:

```
**Q<n> - <title>**: <question, with options when they exist>

Recommended: <answer and the reason for it>
```

Decisions belong to the user. Facts belong to you: look up anything the environment or current documentation can answer instead of asking. When the user supplies a briefing or product document, use it to sharpen your recommendations; the user still confirms every decision.

Record every confirmed answer in the Establishment spec's body, numbered as the questions below are. On the adoption path the answers are drafted there too, in the same body under _Adoption_ beside the plan (A3); the tracker keeps them outside the application tree until the plan is approved. The answers are what make the run repeatable. They belong in the record, not in the conversation; a reason that must outlive the run goes to an ADR or to a comment beside the config it explains, as [GUIDES.md](GUIDES.md#records-and-reports-that-are-not-guides) states. The approved initial scenarios belong there too: they are the behavioral contract the e2e level implements.

An interview ends when its frontier is empty and the user confirms the summary you present.

## Domain

Settle these decisions, in dependency order:

1. **Purpose.** What the system does, for whom, and what makes it worth building rather than buying. The answer to the last part names the core.
2. **Subdomains.** Each area of the problem, classified as:
   - **core**: the differentiator, where the business wins or loses;
   - **supporting**: specific to this business but not a differentiator;
   - **generic**: a solved problem, best served by a library or a third party.
3. **Bounded contexts.** Each context owns one model and one language. At day zero, map contexts to subdomains roughly one to one and prefer fewer, coarser contexts: a boundary is cheap to split later and costly to merge. A generic subdomain served entirely by a third party needs no context of its own; its adapter lives in the context that uses it.
4. **Allowed dependencies.** Directed and acyclic: which context may call which, always through the callee's public interface.
5. **Shape.** The default is a modular monolith with one module per context. When the user wants another shape (one service per context, for example), record an ADR with the reason before moving on.
6. **Language.** For each context, the terms of its model, each with a one- or two-sentence definition and the synonyms to avoid.
7. **Scenario language.** Which language does the business reviewer read the business scenarios in? This fixes the language the scenarios are written and read in, keywords and prose alike; their terms remain the glossary's terms.

   Recommended: the language this interview was conducted in, because the people who already validate the glossary can validate the scenarios without a translation. Choosing a language does not authorize a competing domain model.

8. **Initial business scenarios.** Which business journeys must the initial portfolio cover?

   Recommended: one full journey per bounded context, combined into the fewest journeys that still reach every context. The agent drafts them from the confirmed requirements and `GLOSSARY.md`, and the business reviewer approves their meaning before any step definition is written.

While settling these, sharpen the language actively:

- When the user uses a vague or overloaded term, propose a precise canonical one ("by _account_, do you mean the Customer or the User?").
- When one word means different things in different places, that is evidence of two contexts.
- Invent concrete edge-case scenarios that force the boundaries between concepts into the open.

Write each term into `GLOSSARY.md` at the repository root the moment it resolves, one `##` section per bounded context, using this format:

```md
# <System name>

<One or two sentences on what the system is.>

## <Context name>

<One sentence on what the context owns.>

**<Term>**:
<One or two sentences defining what the term is.>
_Avoid_: <synonym>, <synonym>
```

Keep the glossary to definitions of domain terms. Implementation choices go to ADRs or to code.

## Stack

Read [GATE-CONTRACTS.md](GATE-CONTRACTS.md) before this interview: every recommendation you make here realizes a Gate Contract. The domain interview settled the business scenarios and their language; this interview chooses the executor that runs them, within that language.

Settle these decisions:

1. **Language and runtime**, with exact versions.
2. **Deliverable type and its outermost edge**, which is what the e2e tests drive:

   | Deliverable | Outermost edge |
   |---|---|
   | HTTP service | HTTP requests against the running service |
   | CLI | the built executable, run as a subprocess |
   | Library | the public API of the packed artifact, installed into a throwaway consumer |
   | Frontend | a real browser against the built application |
   | Worker | messages on the real broker, outcomes observed on its outputs |

   Recommended: the outermost edge the table gives for the deliverable, because it proves the artifact as it ships. Offer the [In-process E2E variant](GATE-CONTRACTS.md#in-process-e2e) only when the user asks for it or when your research shows that driving the built artifact offline is expensive - a deliverable whose systems need fake executables, local servers and a process per scenario. The variant drives the scenarios in the test's own process; the Contract states the criteria it replaces and what its ADR must record. The user's approval with a stated reason chooses it, no cost threshold has to be proved, and you never choose it alone.

3. **Infrastructure per context** (database, broker, cache). Integration tests run each one for real, typically in an ephemeral container.
4. **One tool per Gate Contract.** Research the currently maintained tools for the stack and recommend one per Gate, with its exact version. Verify that each tool can enforce the contract's criteria as stated, including the per-context thresholds for core contexts. The E2E row names the executor for the Gherkin scenarios: Cucumber is one option, not a requirement, and the executor must actually run Gherkin feature files in the language the domain interview confirmed. If it cannot run that language, raise it with the user instead of silently changing the language; verify that it can satisfy every E2E criterion, including failing on a wrong assertion and on each vacuous pass the Contract names. Check each tool against the compiler and runtime this interview pins while you pick it: its peer and engine ranges must admit the pinned versions, and any compiler API it reads must be one the pinned compiler major still provides. Check that the version you pick for the mutation tool supports the pinned unit and integration test runner; a tool that assumes a compiler or test runner API the pinned version no longer exposes, or a vulnerability fix to the test runner, can otherwise strand the Gate. An incompatible tool is not the recommendation: present the choice between that tool and a pinned version as the user's decision. This question also names the form of the evidence that the Gate Proof attribution refuses a proof, as [the Gate Proof rules](GATE-CONTRACTS.md#rules-for-every-gate-proof) require it: tests of the attribution that the Entry Points run, or counter-proofs. The answer is recorded with the other answers, as they all are.

   Recommended: tests of the attribution, as the Stack Example does, because an Entry Point then runs them beside the rest of the suite; counter-proofs only when the maintainer will not keep tests of the Harness itself.
5. **Version pinning.** Language dependencies pinned by the ecosystem's lockfile. Standalone binaries (secret scanners, vulnerability scanners) pinned by a declarative version manager such as mise or asdf. Generate or verify the lockfile with the package manager version CI will use; a lockfile resolver can fail on peer dependencies that the installed package manager handles.
6. **Entry Point mechanism.** The task runner native to the ecosystem, or `make` when there is none. The full and fast Entry Points are two named commands of that mechanism, and the full one has the two [modes](GATE-CONTRACTS.md#execution-modes): validation by change, and integral validation. Name the versioned file that holds the selection policy; do not turn either mode into a catalogue of per-check commands in the Guides. Settle how the pre-commit hook that calls the fast Entry Point is versioned and who installs it: installing one changes local git configuration, and in a project that is a subdirectory of a larger repository it runs on every commit to that repository.
7. **CI provider.** Any provider works, since its job is to call the full Entry Point for a change and integral validation on the approved cadence, on a checkout able to run every Gate as written; [SKILL.md](SKILL.md) phase 5 states what that checkout must provide.

8. **Integration route.** How does a change reach the base branch: a local fast-forward, a reviewed pull request, a merge on the hosting service, or more than one of them?

   Recommended: the route the repository already enforces. A protected base branch that rejects a direct push lands every change through a reviewed pull request, and recording that here keeps the next run from rediscovering it. Record the route with the CI choice.

9. **The ref integral validation checks.** Which ref does integral validation validate on its cadence, and how is that ref kept current? A local base branch moves only when someone updates it; a remote one moves with every change that lands.

   Recommended: the remote base branch, fetched as part of the run that validates it, so the result describes the base as it is rather than as the machine last saw it. Record this answer with the CI choice, and in the ADR that records that choice.
10. **Threshold departures.** Present the defaults from GATE-CONTRACTS.md. When the user changes one, record why in an ADR only if the change is surprising and hard to reverse; otherwise the config value alone suffices.
11. **Validation budget and periodic execution.** What time budget does the project approve for validating one change, aside from any universal CI target, and which checks have no reliable reduced scope, or a reduced scope whose measured cost exceeds that budget? Those checks run only under integral validation at a cadence the policy records, and a check made periodic by cost also needs that measurement in the selection policy and the decision in an ADR; state the protection each check gives between executions and the residual risk in between.

    Recommended: take each check's estimated cost from the checks the stack chose and record it in the policy, agree a budget the project's changes can afford, and assign to periodic execution only the checks whose reduced scope would be unreliable or whose reduced scope costs more than that budget, measured. A check made periodic by cost needs that measurement itself recorded, never an estimate of it. Record the budget, cadence and the checks in the selection policy, and the reasoning with the answers in the Establishment spec's body; a budget is a decision, not a universal constant. On the greenfield path no code exists yet to measure, so the cadence approved here is provisional: phase 5 measures the whole-codebase mutation cost on the Walking Skeleton and the user confirms or revises it.

## Adoption

Read [GATE-CONTRACTS.md](GATE-CONTRACTS.md) and complete the inventory in [SKILL.md](SKILL.md) phase A1 before this interview. Bring the inventory to the maintainer: every fact points at the evidence you inspected, and every inference is labelled for confirmation. The frontier is the set of decisions the inventory cannot make. Ask it in rounds; do not ask the maintainer for facts the environment already answers.

Settle these decisions, in dependency order:

1. **Deliverable and outermost edge.** Does the inventory's deliverable and outermost edge match the artefact the business and the e2e level must drive?

   Recommended: confirm what the repository actually delivers; the existing outermost edge is the e2e target. A different edge needs a stated reason and a place in the plan. When the inventory answered that the built deliverable cannot be driven offline cheaply, offer the [In-process E2E variant](GATE-CONTRACTS.md#in-process-e2e) on the same terms: the maintainer's approval with a stated reason, never your own choice, and an ADR in the project that records what the level leaves unproved.

2. **Domain understanding.** Are these the bounded contexts, their kinds, and their language?

   Recommended: preserve the contexts, names, and terms the code and existing docs already use, and classify each as core, supporting, or generic from the evidence. Do not invent a model where the application already has one. Present a conflict between evidence sources as a decision for the maintainer. When the domain already uses one of the skill's terms (Harness, Gate, Guide, Entry Point) in its own sense, the domain keeps it and the Guides the adoption writes qualify the skill's term, recorded in an ADR. When the domain has decided against a global glossary, `GLOSSARY.md` records only its existing vocabulary, citing the source, with each term's identifier in the code; it adds no model. _Avoid_ lists name identifier words, since the Avoided terms Gate matches identifiers.

3. **Boundaries.** Which boundaries and allowed dependencies are intended, and which observed edges are accidental?

   Recommended: treat the enforced context map and public interfaces as the starting declaration and preserve them. Stage an accidental edge for a separate, approved decision; do not refactor it automatically.

4. **Observed behavior and regression priorities.** Which workflows form the regression contract, and where does their evidence live?

   Recommended: start from the existing tests and the workflows the application already exercises. Preserve surprising but stable observed behavior; do not revalidate business correctness. Stage further regression tests where evidence is thin. Exceptionally strong evidence of an obvious error is a localized decision, never an automatic correction and never a reason to stop unrelated adoption. A failing suite, an expectation update and the localized decision follow the [observed-behavior rules](GATE-CONTRACTS.md#observed-behavior).

5. **Existing tools and checks.** Which existing tools and checks satisfy the agreed criteria and are retained, and which do you want replaced?

   Recommended: retain every tool and check that meets its Gate Contract under the adoption criteria; propose a replacement with its reason, compatibility cost, and migration work, and make it only after approval. A check that cannot fail or exercises no meaningful input does not satisfy its Contract, so its Gate stays pending; the check itself may remain as project tooling.

6. **Entry Points and CI.** Do the existing Entry Points and CI arrangement provide the fast and full tiers, call the full Entry Point for a change, and give its two [modes](GATE-CONTRACTS.md#execution-modes) a place to run?

   Recommended: retain working Entry Point names and adapt only what does not meet the Contract. Where the project's integration check is a supervised local run rather than a hosted provider, that run can be the CI the Contract names; record it in an ADR, and record there how a change reaches the base branch and which ref integral validation checks. CI calls the full Entry Point in its change mode and nothing else, on a checkout that gives each Gate what it measures; the approved cadence calls integral validation. Which checks each mode runs, over which scope, at which cadence and under which budget lives in versioned selection policy, not in the Guides.

7. **How a change reaches the base branch.** By which route does a change land on the base branch here: a local fast-forward, a reviewed pull request, a merge on the hosting service, or more than one? The inventory takes the route from the project's instructions, its branch protection and its recent history, and puts it to the maintainer for confirmation.

   Recommended: confirm the route the project actually uses today, not the one its CI document assumes. When the project has changed route since its CI choice was recorded, reconcile that record with the route now in force.

8. **The ref integral validation checks.** Which ref does integral validation validate on its cadence, and how is that ref kept current? A base branch that nobody updates keeps validating a tree that stopped receiving changes, while changes land elsewhere.

   Recommended: the remote base branch, fetched as part of the run that validates it, so the result describes the base as it is. A local branch is the answer only when the project's route updates it, and then the step that updates it is named. Record both answers with the CI choice, and in the ADR that records it.

9. **Gaps and blocked work.** Which discovered gaps are staged now, which stay pending, and which are blocked?

   Recommended: order gaps by the protection they buy. A missing, unexecuted, unproven, or vacuously passing check is pending. A check the environment cannot run is blocked, with what the maintainer must provide recorded beside it.

10. **Stages, scope, budget, cadence, and adoption criteria.** What are the stages, their priorities, the scope of each, and the project's validation budget and cadence? For every Gate the plan adopts, what are its adoption criteria: the scope and cadence it runs under, and which specific existing findings the maintainer accepts as tolerated findings, each at its recorded finding identity? Which checks does validation by change run, which have no reliable reduced scope or a reduced scope measured above the validation budget, and which therefore run only under integral validation? Can the chosen mutation runner limit each mutant to the tests that cover it, and what does the whole-codebase run cost measured, not estimated?

    Recommended: protect the highest-value workflows first, take the cheap high-signal Gates early, and stage expensive checks rather than requiring every analysis before adoption begins. Name each Gate's scope and cadence and the specific tolerated findings it accepts, if any, as [GATE-CONTRACTS.md](GATE-CONTRACTS.md#tolerated-findings) defines them. A Gate without agreed criteria, or whose check would pass vacuously, stays pending; a later entry for legacy debt the plan did not name amends the adoption criteria, approved as the plan was. Agree a budget and cadence for this project; do not import a universal CI target. Record the check list, impacts, scopes, costs, budget and periodic cadence in the versioned selection policy, and state the protection and residual risk of every periodic check. A stage that adopts Mutation is measured first and budgets for writing the tests that measurement shows missing, sized from it rather than from an estimate made before it; for each aggregate Gate whose criteria tolerate findings, the plan states the undetected units the Gate allows with them and without them, so the maintainer approves the widened allowance with its number. This question also settles the form of the evidence that the Gate Proof attribution refuses a proof, as [the Gate Proof rules](GATE-CONTRACTS.md#rules-for-every-gate-proof) require it: keep the tests that exercise the attribution, or use counter-proofs.

    Recommended for that evidence: keep the existing tests, because the adoption path retains tooling that works; when the maintainer rejects tests of the Harness as tests of the tool and not the product, offer counter-proofs and record that choice with these answers.

11. **Plan approval.** Does the plan record every confirmed decision, every Gate's current state, and, for every Gate it expects to adopt, its adoption criteria, the specific tolerated findings it accepts at their recorded finding identity, and the Gate Proof it will carry, and do you approve it?

    Recommended: approve the plan before any change. Drafting it touches nothing in the application, its tests, or its tooling, and no stage starts until the maintainer approves. Approval adopts no Gate; execution and proof do, under the [observed-behavior rules](GATE-CONTRACTS.md#observed-behavior).

This interview ends when the frontier is empty, every stage has its scope, budget, and cadence, every Gate the plan will adopt has its adoption criteria and specific tolerated findings recorded, and the maintainer approves the plan. Keep every confirmed answer outside the application until that approval; A3 drafts it into the Establishment spec's body under _Adoption_, with the plan it approves. This step changes nothing in the application, its tests, or its tooling.
