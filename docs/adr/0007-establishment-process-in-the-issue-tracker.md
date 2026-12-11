# Keep the establishment process in the target repository's issue tracker

## Context

A `bootstrap-harness` run recorded its interview answers, its adoption plan and each stage's completion, the inventory, its measurements, its Gate Proofs and its feedback about the skill as files at the root of the target repository, and [ADR 0003](0003-execute-adoption-to-establishment.md) called them committed decision and run records. A newcomer met documents describing how the Harness was set up rather than what the project is, and the Harness came to point at them: `AGENTS.md`, tolerance-policy decisions, the selection policy and an ADR all cited the plan and its records, so removing the files turned a Gate red. The plan also lived in two places at once, as files and as tracker tickets. [Sanmoo/skills#31](https://github.com/Sanmoo/skills/issues/31) asked for the process to leave the repository.

## Considered Options

- **Committed records, deleted by a closing step**: rejected because the trail then exists only during the run, and nothing keeps the Harness from pointing at a file a later step removes; the reference, not the file, is what makes removal hard.
- **Records in the tracker that the Harness may cite**: rejected because a Guide, a tolerance policy or a selection policy would then depend on a process that ends, so retiring the process would break the rules a newcomer reads.
- **A disposable folder as the only destination**: rejected because the maintainer loses the review trail, and approval is best recorded beside the plan it approves; kept only as the fallback when the maintainer declines a tracker after being asked.

## Decision

The establishment process lives in the target repository's issue tracker as an **Establishment spec**: one parent issue holding the confirmed interview answers in its body, the adoption plan as its body on the adoption path, and one sub-issue per stage on the adoption path or per phase on the greenfield path. Each sub-issue closes with a comment stating its completion and Gate states, and that comment is the Gate Proof record where the sub-issue proves Gates; the comment that closes the spec is the final report, and the spec closes only when the Harness is established. The spec's body changes only by an approved amendment, so it never grows into a status log.

A record points at the Harness; the Harness never points at a record or at the tracker, whether in Gate config, tolerance policies, the selection policy, `AGENTS.md` or the Guides. An ADR may link the issue that motivated it, provided it explains itself without the link. The provenance of a change to the Harness is its reviewed change, which links the stage's sub-issue; a reason that must outlive the run is an ADR or a short comment beside the config it explains, and feedback about the skill goes to an issue in `Sanmoo/skills`. The executable Gate Proof file and the modes' rehearsal script stay versioned, because they re-run the proofs. Where the maintainer declined a tracker, the records live in one disposable folder outside the repository until the step that writes the final report removes it.

An acceptance run of the skill is the one committed record: it stays under `docs/acceptance-runs/` in the skill's repository, as evidence for the text it followed, never in the repository whose Harness it established.

[ADR 0002](0002-adoption-path.md) remains in force: the plan is still a stage record, now in the tracker. This ADR partially supersedes [ADR 0003](0003-execute-adoption-to-establishment.md): only its sentence that makes the interview answers and the Gate Proof record committed files changes, and its rules for executing a plan and reaching establishment stand.
