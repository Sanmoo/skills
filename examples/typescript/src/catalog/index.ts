// The Catalog's public interface: the only module another context or the
// delivery root may import from src/catalog.
import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { CatalogService } from "./application/catalog-service.js";
import { migrateCatalog, PostgresBookRepository } from "./adapters/postgres-book-repository.js";

export type { Book } from "./domain/book.js";
export { BookTitleRequired } from "./domain/book.js";
export type { CatalogService } from "./application/catalog-service.js";

export async function createCatalog(pool: Pool): Promise<CatalogService> {
  await migrateCatalog(pool);
  return new CatalogService(new PostgresBookRepository(pool), randomUUID);
}
