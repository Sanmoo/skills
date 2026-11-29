import type pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  BookTitleRequired,
  createCatalog,
  type CatalogService,
} from "../../../src/catalog/index.js";
import { freshDatabase } from "../database.js";

describe("Catalog against Postgres", () => {
  let pool: pg.Pool;
  let catalog: CatalogService;

  beforeAll(async () => {
    pool = await freshDatabase();
    catalog = await createCatalog(pool);
  });
  afterAll(() => pool.end());

  it("registers a Book and finds it again by its id", async () => {
    const book = await catalog.register("The Dispossessed");
    expect(book.title).toBe("The Dispossessed");
    expect(await catalog.find(book.id)).toEqual(book);
  });

  it("keeps each Book apart", async () => {
    const first = await catalog.register("Kindred");
    const second = await catalog.register("Parable of the Sower");
    expect(first.id).not.toBe(second.id);
    expect((await catalog.find(second.id))?.title).toBe("Parable of the Sower");
  });

  it("finds no Book for an unknown or malformed id", async () => {
    expect(await catalog.find("00000000-0000-4000-8000-000000000000")).toBeUndefined();
    expect(await catalog.find("not-an-id")).toBeUndefined();
  });

  it("refuses a Book without a title and stores nothing", async () => {
    await expect(catalog.register(" ")).rejects.toThrow(BookTitleRequired);
    const { rows } = await pool.query(
      "SELECT count(*)::int AS n FROM catalog.books WHERE title = ''",
    );
    expect(rows[0]).toEqual({ n: 0 });
  });

  it("migrates idempotently", async () => {
    await expect(createCatalog(pool)).resolves.toBeDefined();
  });
});
