# Architecture

## Intent

The service is a modular monolith with one module per bounded context under `src/`, named as in [GLOSSARY.md](../../GLOSSARY.md). One deployable keeps the day-zero cost low; one module per context keeps each model and its language apart, so a context can later become a service of its own without untangling it first. The delivery root (`src/http/` and the composition in `src/main.ts`) is not a context: it translates requests into calls on each context's public interface and holds no domain rule.

Boundaries are enforced rather than trusted, because an import that crosses a boundary is cheap to write and expensive to find later. Lending is the core context; its modules carry the stricter mutation threshold.

## Judgment

- A new concept belongs to the context whose language already defines it. When it needs a term no context defines, settle the term in the glossary first.
- One word meaning two things is evidence of two contexts. Prefer splitting a context later over merging two now: a split is cheap, a merge is not.
- A context reaches another only through that context's `index.ts`, and only along a dependency the context map declares. When a change needs a new dependency, change the map in the same change and say why.
- Keep the domain model free of infrastructure: a domain module imports only its own context's domain. Ports live in the application layer; adapters implement them.
- Open an ADR when a decision is hard to reverse, surprising without its context, and the result of a real trade-off, such as another shape than a modular monolith or one database per context.

## Pointers

- The context map, with each context's subdomain kind and allowed dependencies: [harness/contexts.json](../../harness/contexts.json).
- The context boundaries rules generated from it: [.dependency-cruiser.boundaries.cjs](../../.dependency-cruiser.boundaries.cjs).
- The dependency rule for domain models: [.dependency-cruiser.domain.cjs](../../.dependency-cruiser.domain.cjs).
- The mutation thresholds, the core one included: [harness/mutation.json](../../harness/mutation.json).
- The composition of the deliverable as it ships: [src/main.ts](../../src/main.ts).
