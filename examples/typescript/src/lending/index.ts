// Lending's public interface: the only module the delivery root may import
// from src/lending.
import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import type { CatalogService } from "../catalog/index.js";
import { LendingService } from "./application/lending-service.js";
import { migrateLending, PostgresLoanRepository } from "./adapters/postgres-loan-repository.js";

export type { LoanView, LoanRequest, ReturnRequest } from "./application/lending-service.js";
export type { LendingService } from "./application/lending-service.js";
export { BorrowerRequired } from "./domain/loan.js";

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function createLending(pool: Pool, catalog: CatalogService): Promise<LendingService> {
  await migrateLending(pool);
  return new LendingService(
    new PostgresLoanRepository(pool),
    async (bookId) => (await catalog.find(bookId)) !== undefined,
    randomUUID,
    today,
  );
}
