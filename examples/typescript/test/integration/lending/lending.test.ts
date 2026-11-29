import type pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createCatalog, type CatalogService } from "../../../src/catalog/index.js";
import {
  BorrowerRequired,
  createLending,
  today,
  type LendingService,
} from "../../../src/lending/index.js";
import { freshDatabase } from "../database.js";

describe("Lending against Postgres", () => {
  let pool: pg.Pool;
  let catalog: CatalogService;
  let lending: LendingService;

  beforeAll(async () => {
    pool = await freshDatabase();
    catalog = await createCatalog(pool);
    lending = await createLending(pool, catalog);
  });
  afterAll(() => pool.end());

  it("lends a registered Book and consults the Loan", async () => {
    const book = await catalog.register("The Dispossessed");
    const result = await lending.lend(book.id, "Ada");
    if (result.kind !== "loaned") throw new Error(`expected a Loan, got ${result.kind}`);
    expect(result.loan).toMatchObject({
      bookId: book.id,
      borrower: "Ada",
      loanedOn: today(),
      returnedOn: undefined,
      open: true,
      overdue: false,
    });
    expect(await lending.consult(result.loan.id)).toEqual(result.loan);
  });

  it("refuses a Loan for a Book absent from the Catalog", async () => {
    expect(await lending.lend("00000000-0000-4000-8000-000000000000", "Ada")).toEqual({
      kind: "book-not-found",
    });
    const { rows } = await pool.query(
      "SELECT count(*)::int AS n FROM lending.loans WHERE borrower = 'Nobody'",
    );
    expect(rows[0]).toEqual({ n: 0 });
  });

  it("refuses a Loan without a Borrower", async () => {
    const book = await catalog.register("Kindred");
    await expect(lending.lend(book.id, " ")).rejects.toThrow(BorrowerRequired);
  });

  it("records the Return once and keeps it", async () => {
    const book = await catalog.register("Parable of the Sower");
    const loaned = await lending.lend(book.id, "Grace");
    if (loaned.kind !== "loaned") throw new Error("expected a Loan");
    const returned = await lending.recordReturn(loaned.loan.id);
    expect(returned).toMatchObject({
      kind: "returned",
      loan: { returnedOn: today(), open: false },
    });
    expect(await lending.consult(loaned.loan.id)).toMatchObject({
      returnedOn: today(),
      open: false,
    });
    expect(await lending.recordReturn(loaned.loan.id)).toEqual({ kind: "already-returned" });
  });

  it("knows no Loan for an unknown or malformed id", async () => {
    expect(await lending.consult("00000000-0000-4000-8000-000000000000")).toBeUndefined();
    expect(await lending.consult("not-an-id")).toBeUndefined();
    expect(await lending.recordReturn("not-an-id")).toEqual({ kind: "loan-not-found" });
  });

  it("stores the Due Date the lending policy set", async () => {
    const book = await catalog.register("Lilith's Brood");
    const loaned = await lending.lend(book.id, "Ada");
    if (loaned.kind !== "loaned") throw new Error("expected a Loan");
    const { rows } = await pool.query<{ days: number }>(
      "SELECT (due_date - loaned_on)::int AS days FROM lending.loans WHERE id = $1",
      [loaned.loan.id],
    );
    expect(rows[0]).toEqual({ days: 21 });
  });
});
