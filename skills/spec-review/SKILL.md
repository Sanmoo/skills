---
name: spec-review
description: Adversarial review of a spec or its tickets, before any code exists, along two axes - Design and Implementability. Use before publishing a spec or tickets to an issue tracker, or when the user asks to review a spec, a ticket or a ticket breakdown.
---

# Spec Review

Fresh-context reviewers try to break a plan while changing it is still cheap. You lead the review and answer for the plan: reviewers challenge it, and a human decision changes only through another human decision.

- **Design** tries to prove the solution does not work or does not solve the request.
- **Implementability** reads as the agent that will implement it, with the spec and the ticket and nothing from the conversation.

## 1. Pin the artifact

| Artifact                                               | Axes             |
| ------------------------------------------------------ | ---------------- |
| A spec                                                 | Both             |
| A spec and its tickets, drafted together               | Both, on the set |
| Tickets of a spec that already went through the review | Implementability |
| Tickets with no reviewed spec behind them              | Both             |

Each artifact is reviewed **once per publication**, in the most complete form it will be published in, with the blocking edges when there are tickets.

- **Draft** (the usual case: another skill or the user is about to publish): review it before asking the user to approve it, or before publishing when nobody asks for approval.
- **Already published** (the user passed an issue or a path): fetch the body, the comments, and the parent spec or sub-issues, the way the repo's tracker doc says.

In a new temporary directory outside the repository, make one directory per axis holding only the material step 2 gives it, so neither reviewer finds the other's files beside its own:

- `request.md`: the original request, in the user's words.
- `decisions.md`: the decisions the user made, consolidated. For an artifact already published, the ones its body and comments record.
- the draft: the spec, and one file per ticket.

## 2. Launch the reviewers

One sub-agent per axis, in parallel, each with a fresh context window. Use a general-purpose agent type and tell it to stay read-only: an agent type that brings its own review brief, such as one that checks code against a spec, would answer a different question.

**Model.** When the user's instructions point to model preferences, take the list for the axis's kind of work: **technical design** for Design, **ticket implementation** for Implementability. Start at the first entry, with its effort. Move to the next one only when the launch fails or the agent ends on a provider error (quota, authentication, outage, unknown model); a thin report or "no findings" is an answer, not a failure. When the list runs out, stop and tell the user. With no list, use the session's model.

Give each reviewer the paths of its material and nothing else:

| Material                                       | Design | Implementability |
| ---------------------------------------------- | :----: | :--------------: |
| Original request                               |  yes   |       yes        |
| Consolidated human decisions                   |  yes   |        no        |
| Draft of the spec and tickets                  |  yes   |       yes        |
| The repository: code, docs, its planning rules |  yes   |       yes        |
| Conversation history                           |   no   |        no        |
| The other reviewer's report                    |   no   |        no        |

The repo's planning rules are whatever it documents about writing specs and tickets (often `docs/agents/grilling.md`); name the files in the prompt.

**Design brief:** "Try to prove this solution does not work or does not solve the request. Look for: decisions that contradict each other; a premise the code disproves; a failure scenario with no answer; a violated ADR, invariant or contract; a requirement of the request left out; a requirement whose cost is out of proportion to its benefit, with the simpler alternative."

**Implementability brief:** "You will implement this with only the spec and the ticket in hand. Look for: a product or architecture decision left to you; an acceptance criterion that is ambiguous or cannot be verified; a missing or superfluous blocking edge; a ticket that does not fit in one fresh context window; an intermediate delivery that leaves the system inconsistent; a gap between tickets; information the text assumes and never states."

Add to both: "Read only. Check claims against the code before reporting. For each finding give the problem, the evidence (the draft's sentence or the code excerpt), a concrete scenario, the smallest fix, and whether it needs a human decision. 'No findings' is a valid answer."

## 3. Handle every finding

Check each finding against the code or the draft yourself, then:

| Finding                                  | Handling                                     |
| ---------------------------------------- | -------------------------------------------- |
| Factual error                            | Fix it                                       |
| Decision already made, missing from text | Complete the text                            |
| Weak acceptance criterion                | Sharpen it                                   |
| New product or architecture decision     | Take it to the user, as a round of questions |
| Suggestion with no demonstrated benefit  | Discard it, with the reason                  |
| Scope increase                           | Enters only with the user's approval         |

For an artifact **already published**, present the findings and the edits you propose, and edit the tracker only after the user approves.

**Done when** every finding is fixed, answered by the user, or discarded with a reason.

## 4. Verify, at most once

Only when step 3 changed the design, the contracts or the split. Launch the same axes in fresh contexts, with the findings and the revised draft, to check three things and nothing else: were the findings resolved, did the fixes create a contradiction or a gap, and did the new human decisions land correctly? An approved decision reopens only on new evidence.

There is no further round. Whatever is left goes to the user, and nothing is published with a known blocker.

## 5. Report and return

Tell the user, briefly: which model ran each axis, what changed in the draft, what was discarded and why, and what is still open. Then go back to the publication the review interrupted, under its own approval rules. When it has none and nothing is open, publish without asking.
