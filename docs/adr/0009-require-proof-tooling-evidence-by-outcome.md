# Require evidence about the proof tooling by its outcome, not by tests

## Context

The Gate Proof rules under "Red for its own reason" said the attribution rules "are themselves tested, so proof tooling that miscounts fails a check instead of recording a Gate as proved". That prescribed one technique, tests of the tooling run inside an Entry Point, and the adoption path could not set it aside: adoption criteria specialize a Gate Contract and "never replace or weaken" it, so they could not drop the obligation either. An adoption run removed the Harness's own unit tests, reasoning that they test the tool and not the product, since a Gate is shown to work by its Gate Proof and the selection by the rehearsal (Sanmoo/remote-workstation#38); the run was then left with no permitted form of evidence, and the attribution that records every Gate as proved was exercised by nothing that could fail. [Sanmoo/skills#40](https://github.com/Sanmoo/skills/issues/40) records the gap.

## Considered Options

- **Keep tests as the only form.** Rejected because it requires a maintainer to keep tests of the tooling they have reason to delete, and an obligation refused in principle leaves the proof record unattributed rather than strengthened.
- **Make the evidence optional, with the residual risk recorded at A2.** Rejected because the obligation would shrink to a scope a plan may narrow: proof tooling that miscounts would keep reporting Gates as proved, and a recorded risk checks nothing. A risk statement is not evidence.
- **Fix the outcome and leave the technique to the project.** Chosen: the Contract says what must be shown, and two forms satisfy it.

## Decision

Two points. The evidence about the Harness's own proof tooling is mandatory on both starting paths, and no adoption criterion narrows or removes it. The Contract fixes the outcome rather than the technique: a repeatable command exercises every case in which the attribution must refuse a proof - another Gate red, several checks red, no check red, a tool that crashed, an environment that could not run the Gate, and a scope analyzed other than the declared one, with any case added to that rule later - and it fails when the attribution records the proof instead of refusing it. Tests of the attribution that an Entry Point runs satisfy it, and so do **counter-proofs**: deliberate violations the attribution must refuse, run like Gate Proofs and outside both Entry Points. The stack interview chooses the form on the greenfield path, recommending tests of the attribution, and the adoption interview chooses it on the adoption path, recommending that existing tests be kept and offering counter-proofs when the maintainer rejects tests of the Harness as tests of the tool and not the product.

## Consequences

A project can be established without tests of its own Harness and still report attributable Gate Proofs: the counter-proofs show what the attribution refuses, and the evidence is a command anyone can repeat beside the proofs it protects. The E2E Gate's executor verification follows the same rule and is now the E2E Contract's own versioned, repeatable command, outside both Entry Points and recorded in the Gate Proof record, so both starting paths carry it; what a Gate Proof is does not change. A case later added to "Red for its own reason" enlarges the required evidence without editing the rule twice. The cost is a proof record that holds more than Gate rows, and a Harness that keeps a second kind of executable evidence - the attribution's tests or its counter-proofs - alive beside the Gate Proofs.
