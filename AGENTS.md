# Sanmoo/skills

Personal agent skills, installed with the skills CLI. Each skill lives in `skills/<name>/`.

- `make check` is the full Entry Point and the one CI calls for a change; a change is done when it is green. `make check-fast` runs the offline subset.
- `main` is protected on the remote: a change lands from its branch through a pull request, in a fast-forward from the branch's starting checkout, and never by a direct push to `main`, which the remote rejects. Push the branch, open the PR, and report its URL.
- The output of a run is not committed — a Gate Proof report, test output, a rehearsal log: it describes one tree at one moment, not the current one. Commit what reproduces it: the command, the workflow, or the executable proof file that ties each Gate's proof to its outcome.
- The code is the source of truth; see [ADR 0001](docs/adr/0001-code-is-the-source-of-truth.md). Name things after [GLOSSARY.md](GLOSSARY.md): terms under `_Avoid_` fail the check.
- This repository's own Harness is the minimal one that guards these documents; the TypeScript Stack Example is where the skill's Gate Contracts, including the two validation modes, are realized and rehearsed.
- A skill is ready for use only after an acceptance run of each of its starting paths has followed its current text, as [GLOSSARY.md](GLOSSARY.md) defines one. A change that alters a Gate Contract's obligation or a phase's **Done when** needs a new acceptance run of the paths it touches before the skill is called ready again; a wording change does not.
- Read [docs/adr/](docs/adr/) before changing the principles a skill rests on.
- Record follow-up work as GitHub Issues on `Sanmoo/skills`.

## Agent skills

### Issue tracker

Issues live as GitHub Issues on `Sanmoo/skills` (via `gh` CLI). See `docs/agents/issue-tracker.md`.

### Triage labels

Default canonical vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Out of scope

Rejected enhancements are recorded in `.out-of-scope/`, one file per concept, so the same request is not re-litigated. Check it before triaging a new enhancement.

### Domain docs

Single-context: root `GLOSSARY.md` + `docs/adr/`. See `docs/agents/domain.md`.
