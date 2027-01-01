---
name: grill-issue
description: Grill an existing needs-info issue to a shared understanding, then rewrite its body as the spec, split it into tickets when needed, and label each ticket for whoever will work it.
disable-model-invocation: true
---

# Grill Issue

One run takes an issue from `needs-info` to labeled, workable tickets. It composes five other skills by name: `grilling`, `domain-modeling`, `to-spec`, `to-tickets`, `spec-review`. Read each one's `SKILL.md` when its phase starts, and follow it except where this file overrides it. Look for `<name>/SKILL.md` beside this skill first, then in the harness's other skill directories: a sandbox can mirror each skill at a different path. If a skill is in none of them, stop and tell the user which one.

Talk to the user in Brazilian Portuguese throughout, in **plain style**: every message, from the opening re-pitch through each grilling question to both checkpoints, gives the little context the user needs to follow it, follows the ASD-STE100 Simplified Technical English rules in Portuguese (short sentences, one idea each, active voice), and names things with the ubiquitous language of the repo's `GLOSSARY.md` (follow `GLOSSARY-MAP.md` if there is one). A question states the situation before it asks. What lands in the tracker (spec, tickets, comments) keeps the language the repository already uses.

The argument is the issue reference (number or URL). Read and write the tracker the way the repo's `docs/agents/issue-tracker.md` says; without one, use `gh`.

## 1. Open

1. Fetch the issue: body, comments and labels. If it lacks `needs-info`, say so and continue.
2. Read the `grilling` and `domain-modeling` skills.
3. Write the first message as a **re-pitch** of the issue in plain style. Then ask round 1.

## 2. Grill

Run `grilling` and `domain-modeling` as written, in the issue's repository: glossary terms and ADRs land there as they resolve. Every round is in plain style: each question's body explains the situation behind the decision before the options.

**Done when** the frontier is empty.

## 3. Understanding checkpoint

Summarize the shared understanding, then ask one grilling-format question: confirm it and pick one outcome, with your recommended outcome and its reason after the ➡️, as in every round:

- **Spec**: continue to step 4.
- **Wontfix**: comment the reason on the issue, swap `needs-info` for `wontfix`, close it. Done.
- **Still needs-info**: comment what was decided and the open question, keep the label. Done.

## 4. Publish checkpoint

Read the `to-spec` skill and draft the spec from its template. Then decide the split: if the implementation fits in one fresh context window as a single vertical slice, it is **one ticket**, the issue itself; otherwise read the `to-tickets` skill and draft the tickets with their blocking edges.

Propose a label for each ticket with a one-line reason. When the repo's `docs/agents/triage-labels.md` exists, it decides; otherwise:

- `factory:ready-for-agent` when the repo has that label and an agent can do the ticket AFK.
- `ready-for-agent` when an agent can do it but not AFK (elevated permissions, interactive steps).
- `ready-for-human` otherwise.

A ticket gets `ready-for-agent` or `factory:ready-for-agent`, one of the two.

Read the `spec-review` skill and run it once on the whole draft, spec and tickets together, before asking for approval.

Ask all of it as one grilling-format round: the test seams (`to-spec`'s check), one ticket or the breakdown (`to-tickets`' quiz), and the labels. Iterate until the user approves.

## 5. Publish

Apply the approved plan without further stops. These override `to-spec` and `to-tickets`:

1. Replace the issue body with the spec; the tracker's edit history keeps the original. Remove `needs-info`.
2. **One ticket**: add its label to the issue.
3. **Several**: create them as sub-issues of the issue, blockers first, each with its label. The parent issue keeps the spec and gets no triage label.

**Done when** every ticket has its label and the issue has lost `needs-info`. Report the links.
