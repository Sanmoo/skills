# Testing strategy

## Intent

Three levels, each with its own job:

- **Unit** tests pin down each context's domain model through its public functions. They perform no I/O and replace nothing this project owns.
- **Integration** tests prove each context works with its real infrastructure: the services and adapters against a real Postgres in an ephemeral container, and the delivery handlers against those services. A test double stands in only for a third-party system, at the context's boundary.
- **E2E** scenarios prove the deliverable works as shipped. They are Gherkin feature files in English, the language the business reviewer reads, using the glossary's terms. Each drives the built service, started as its own process, over HTTP once it reports it is ready; together they reach every context.

Mutation testing runs the unit and integration levels against mutated source, so it shows whether the tests would notice a wrong change, which coverage alone cannot.

## Judgment

- Test a domain rule at the unit level, an adapter or a handler at the integration level, and a business journey at the e2e level. When a behavior can be tested lower, test it lower.
- A candidate scenario earns a place in the e2e portfolio only when it is a full business journey that adds evidence about the built artifact, the connections between its parts, or its public edge. A protocol detail, such as a status code for a malformed body, stays an integration case.
- A scenario states a business goal, the conditions before it, and the observable outcome, in the glossary's terms. Requests, status codes and payloads belong in the step definitions, never in the feature files.
- The business reviewer approves a new or changed scenario's meaning before its step definitions are written.
- Before changing a behavior that exists, pin it down with a test that records what it does today, surprising parts included; that test records the behavior, it does not judge whether it is right.
- Use a test double only for a third-party system at the boundary, never for a module of this project.

## Pointers

- Unit tests: [test/unit/](../../test/unit/), run by [vitest.unit.config.ts](../../vitest.unit.config.ts).
- Integration tests: [test/integration/](../../test/integration/), run by [vitest.integration.config.ts](../../vitest.integration.config.ts) with the Postgres container started in [test/integration/postgres.global.ts](../../test/integration/postgres.global.ts).
- E2E scenarios: [features/](../../features/), with their step definitions in [features/step_definitions/](../../features/step_definitions/) and the running service in [features/support/service.ts](../../features/support/service.ts); the executor's config is [cucumber.mjs](../../cucumber.mjs), and [scripts/run-e2e.mjs](../../scripts/run-e2e.mjs) refuses a run that passes vacuously.
- Mutation: [stryker.config.mjs](../../stryker.config.mjs), [vitest.mutation.config.ts](../../vitest.mutation.config.ts) and the thresholds in [harness/mutation.json](../../harness/mutation.json).
