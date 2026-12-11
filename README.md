# skills

Personal agent skills by Samuel Santos, installable with the [skills CLI](https://github.com/vercel-labs/skills).

`bootstrap-harness` has two starting paths: it establishes a Harness from day zero in a greenfield repository, and adopts one in an existing application through a staged plan the maintainer approves and the skill executes stage by stage, reporting the Harness established only when every Gate is adopted. An existing application keeps its legacy debt as specific tolerated findings in a versioned tolerance policy instead of a count, and new code is still held to the Contract's normal limits. A run's own trail - the confirmed interview answers, the plan, each stage's record and the final report - lives in an Establishment spec in the target repository's issue tracker, never as a versioned process record: a record points at the Harness, and the Harness never points back at a record.

Status: the greenfield path has had its acceptance run ([#23](https://github.com/Sanmoo/skills/issues/23)); the gaps it exposed are fixed in the text and the affected proofs re-ran, as [its record](docs/acceptance-runs/2026-11-29-greenfield-typescript/SKILL-FEEDBACK.md) states. The adoption path has had its first acceptance run ([#24](https://github.com/Sanmoo/skills/issues/24)), on an existing application; [its record](docs/acceptance-runs/2026-11-21-adoption-software-factory-durable/SKILL-FEEDBACK.md) lists the gaps it exposed, all fixed in the text. Some of those fixes change Gate Contract obligations and phases of both paths, and the establishment process has since left the target repository ([#31](https://github.com/Sanmoo/skills/issues/31)); that change redefines the **Done when** of both paths. So `bootstrap-harness` is not ready for use until new acceptance runs of both paths follow the current text. Those runs are what keep their own record here, under [docs/acceptance-runs/](docs/acceptance-runs/), as evidence for the text they follow.

List the available skills:

```sh
npx skills add Sanmoo/skills --list
```

Install one:

```sh
npx skills add Sanmoo/skills --skill <name>
```

## License

[MIT](LICENSE)

## Stack Examples

Non-normative realizations of the Gate Contracts for specific stacks live in [examples/](examples/). Start with the [TypeScript example](examples/typescript/AGENTS.md); the 2026-11-29 greenfield run that generated it kept its [interview answers](docs/acceptance-runs/2026-11-29-greenfield-typescript/INTERVIEW-ANSWERS.md), its [Gate Proofs](docs/acceptance-runs/2026-11-29-greenfield-typescript/GATE-PROOFS.md) and [what it exposed in the skill](docs/acceptance-runs/2026-11-29-greenfield-typescript/SKILL-FEEDBACK.md) under [docs/acceptance-runs/](docs/acceptance-runs/), not in the example.
