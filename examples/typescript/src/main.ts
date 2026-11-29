// The composition root: the deliverable as it ships. It wires each context to
// its infrastructure and decides which routes the service exposes.
import pg from "pg";
import { createCatalog } from "./catalog/index.js";
import { createLending } from "./lending/index.js";
import { catalogHandlers, lendingHandlers } from "./http/handlers.js";
import { serve } from "./http/server.js";

const pool = new pg.Pool({ connectionString: process.env["DATABASE_URL"] });
const catalogService = await createCatalog(pool);
const catalog = catalogHandlers(catalogService);
const lending = lendingHandlers(await createLending(pool, catalogService));

const server = serve({
  "GET /health": () => Promise.resolve({ status: 200, body: { ready: true } }),
  "POST /catalog/books": catalog.registerBook,
  "GET /catalog/books/:id": catalog.findBook,
  "POST /lending/loans": lending.takeOnLoan,
  "GET /lending/loans/:id": lending.consultLoan,
  "POST /lending/loans/:id/return": lending.recordReturn,
});

server.listen(Number(process.env["PORT"] ?? 0), "127.0.0.1", () => {
  const address = server.address();
  const port = typeof address === "object" && address !== null ? address.port : 0;
  // The readiness signal the e2e level waits for.
  console.log(`listening on port ${String(port)}`);
});

const stop = () => {
  server.close();
  void pool.end();
};
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
