# Coding standards

## Judgment

- Name types, functions, variables, routes and scenario steps after the glossary's terms. When no term fits, add one to [GLOSSARY.md](../../GLOSSARY.md) before inventing a name; never use a word listed under _Avoid_.
- Prefer one deep module behind a small interface over several shallow ones. A context exports from its `index.ts` only what another module needs.
- Within a context, put a rule about the domain in `domain/`, the orchestration of a use case and its ports in `application/`, and the code that talks to infrastructure in `adapters/`.
- Keep a domain operation a plain function or value over plain data; let the application layer decide when it runs and what it is stored in.
- Return an expected outcome, such as a Book not found, as a value the caller must handle; throw only for a broken invariant or an unexpected failure.

## Pointers

- Formatting: [.prettierrc.json](../../.prettierrc.json) and [.prettierignore](../../.prettierignore).
- Lint rules: [eslint.config.mjs](../../eslint.config.mjs).
- Static metrics: complexity in [eslint.metrics.config.mjs](../../eslint.metrics.config.mjs), duplication in [.jscpd.json](../../.jscpd.json), cycles in [.dependency-cruiser.cycles.cjs](../../.dependency-cruiser.cycles.cjs).
- Type checking: [tsconfig.json](../../tsconfig.json).
