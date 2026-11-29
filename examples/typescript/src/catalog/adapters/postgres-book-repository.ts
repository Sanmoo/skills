import type { Pool } from "pg";
import type { Book } from "../domain/book.js";
import type { BookRepository } from "../application/catalog-service.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function migrateCatalog(pool: Pool): Promise<void> {
  await pool.query("CREATE SCHEMA IF NOT EXISTS catalog");
  await pool.query(
    "CREATE TABLE IF NOT EXISTS catalog.books (id uuid PRIMARY KEY, title text NOT NULL)",
  );
}

export class PostgresBookRepository implements BookRepository {
  constructor(private readonly pool: Pool) {}

  async save(book: Book): Promise<void> {
    await this.pool.query("INSERT INTO catalog.books (id, title) VALUES ($1, $2)", [
      book.id,
      book.title,
    ]);
  }

  async findById(id: string): Promise<Book | undefined> {
    if (!UUID.test(id)) return undefined;
    const result = await this.pool.query<{ id: string; title: string }>(
      "SELECT id, title FROM catalog.books WHERE id = $1",
      [id],
    );
    const row = result.rows[0];
    return row === undefined ? undefined : { id: row.id, title: row.title };
  }
}
