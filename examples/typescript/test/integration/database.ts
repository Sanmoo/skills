import { randomUUID } from "node:crypto";
import pg from "pg";
import { inject } from "vitest";

// A fresh database per test file on the run's real Postgres, so files never
// see each other's rows.
export async function freshDatabase(): Promise<pg.Pool> {
  const url = inject("postgresUrl");
  const name = `test_${randomUUID().replaceAll("-", "")}`;
  const admin = new pg.Client({ connectionString: url });
  await admin.connect();
  await admin.query(`CREATE DATABASE ${name}`);
  await admin.end();
  const target = new URL(url);
  target.pathname = `/${name}`;
  return new pg.Pool({ connectionString: target.toString() });
}
