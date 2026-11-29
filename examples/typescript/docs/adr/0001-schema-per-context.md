# 0001 - One Postgres instance, one schema per context

**Context.** Lending and Catalog each own their data, and Q3 of the stack interview gives each context a Postgres of its own. At this size two database servers would double the containers every integration and e2e run starts, for no isolation the code does not already enforce.

**Decision.** One Postgres 17.2 instance holds a schema per context: Lending owns `lending`, Catalog owns `catalog`. Neither context reads the other's schema or declares a foreign key into it; Lending asks the Catalog through its public interface.

**Reason.** Ownership stays per context, so splitting a schema into its own instance later moves configuration, not code. Rejected: one shared schema, which would let a query cross the boundary the context map forbids.
