import type pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createCatalog } from "../../../src/catalog/index.js";
import { createLending } from "../../../src/lending/index.js";
import { catalogHandlers, lendingHandlers } from "../../../src/http/handlers.js";
import { freshDatabase } from "../database.js";

describe("delivery handlers against Postgres", () => {
  let pool: pg.Pool;
  let catalog: ReturnType<typeof catalogHandlers>;
  let lending: ReturnType<typeof lendingHandlers>;

  beforeAll(async () => {
    pool = await freshDatabase();
    const catalogService = await createCatalog(pool);
    catalog = catalogHandlers(catalogService);
    lending = lendingHandlers(await createLending(pool, catalogService));
  });
  afterAll(() => pool.end());

  const request = (body: unknown, params: Record<string, string> = {}) => ({ body, params });

  it("registers and finds a Book", async () => {
    const created = await catalog.registerBook(request({ title: "Kindred" }));
    expect(created).toMatchObject({ status: 201, body: { title: "Kindred" } });
    const { id } = created.body as { id: string };
    expect(await catalog.findBook(request(undefined, { id }))).toEqual({
      status: 200,
      body: { id, title: "Kindred" },
    });
    expect(await catalog.findBook(request(undefined, {}))).toEqual({
      status: 404,
      body: { error: "Book not found" },
    });
  });

  it("rejects an invalid request body", async () => {
    expect(await catalog.registerBook(request("title"))).toEqual({
      status: 400,
      body: { error: "A Book needs a title to be registered in the Catalog" },
    });
    expect(await catalog.registerBook(request({ title: 7 }))).toMatchObject({ status: 400 });
    expect(await catalog.registerBook(request(null))).toMatchObject({ status: 400 });
    const book = await catalog.registerBook(request({ title: "Dawn" }));
    const { id } = book.body as { id: string };
    expect(await lending.takeOnLoan(request({ bookId: id }))).toEqual({
      status: 400,
      body: { error: "A Loan is made to a Borrower" },
    });
  });

  it("lends, consults and records the Return of a Loan", async () => {
    const book = await catalog.registerBook(request({ title: "Wild Seed" }));
    const { id: bookId } = book.body as { id: string };
    const loaned = await lending.takeOnLoan(request({ bookId, borrower: "Ada" }));
    expect(loaned).toMatchObject({ status: 201, body: { bookId, borrower: "Ada", open: true } });
    const { id } = loaned.body as { id: string };
    expect(await lending.consultLoan(request(undefined, { id }))).toMatchObject({
      status: 200,
      body: { id, open: true },
    });
    expect(await lending.recordReturn(request(undefined, { id }))).toMatchObject({
      status: 200,
      body: { id, open: false },
    });
    expect(await lending.recordReturn(request(undefined, { id }))).toEqual({
      status: 409,
      body: { error: "Return already recorded" },
    });
  });

  it("reports what it cannot find", async () => {
    const unknown = "00000000-0000-4000-8000-000000000000";
    expect(await lending.takeOnLoan(request({ bookId: unknown, borrower: "Ada" }))).toEqual({
      status: 404,
      body: { error: "Book not found" },
    });
    expect(await lending.consultLoan(request(undefined, { id: unknown }))).toEqual({
      status: 404,
      body: { error: "Loan not found" },
    });
    expect(await lending.recordReturn(request(undefined, { id: unknown }))).toEqual({
      status: 404,
      body: { error: "Loan not found" },
    });
  });

  it("lets an unexpected failure through", async () => {
    await pool.query("DROP TABLE catalog.books CASCADE");
    await expect(catalog.registerBook(request({ title: "Bloodchild" }))).rejects.toThrow();
  });
});
