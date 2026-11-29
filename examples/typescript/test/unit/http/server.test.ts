import { describe, expect, it } from "vitest";
import { match, type Routes } from "../../../src/http/server.js";

const ok = () => Promise.resolve({ status: 200, body: null });
const other = () => Promise.resolve({ status: 201, body: null });
const routes: Routes = {
  "GET /lending/loans/:id": ok,
  "POST /lending/loans/:id/return": other,
};

describe("route matching", () => {
  it("matches the method, the literal segments and the parameters", () => {
    expect(match(routes, "GET", "/lending/loans/a%20b")).toEqual({
      handler: ok,
      params: { id: "a b" },
    });
    expect(match(routes, "POST", "/lending/loans/7/return")?.handler).toBe(other);
  });

  it("matches nothing else", () => {
    expect(match(routes, "POST", "/lending/loans/7")).toBeUndefined();
    expect(match(routes, "GET", "/lending/loans")).toBeUndefined();
    expect(match(routes, "GET", "/lending/books/7")).toBeUndefined();
    expect(match(routes, "GET", "/lending/loans/7/return")).toBeUndefined();
  });
});
