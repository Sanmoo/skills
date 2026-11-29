import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { serve } from "../../../src/http/server.js";

describe("the HTTP server over node:http", () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    server = serve({
      "POST /echo/:name": (request) =>
        Promise.resolve({ status: 202, body: { params: request.params, body: request.body } }),
      "GET /broken": () => Promise.reject(new Error("broken on purpose")),
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    baseUrl = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`;
  });
  afterAll(() => new Promise((resolve) => server.close(resolve)));

  const call = async (method: string, path: string, body?: string) => {
    const init: RequestInit = { method };
    if (body !== undefined) init.body = body;
    const response = await fetch(`${baseUrl}${path}`, init);
    return {
      status: response.status,
      type: response.headers.get("content-type"),
      body: await response.json(),
    };
  };

  it("hands the route's parameters and the JSON body to its handler", async () => {
    expect(await call("POST", "/echo/a%20b?ignored=1", '{"title":"Kindred"}')).toEqual({
      status: 202,
      type: "application/json",
      body: { params: { name: "a b" }, body: { title: "Kindred" } },
    });
  });

  it("passes no body when there is none or it is not JSON", async () => {
    expect((await call("POST", "/echo/x")).body).toEqual({ params: { name: "x" } });
    expect((await call("POST", "/echo/x", "{not json")).body).toEqual({ params: { name: "x" } });
  });

  it("answers an unknown route with 404", async () => {
    expect(await call("GET", "/echo/x")).toEqual({
      status: 404,
      type: "application/json",
      body: { error: "No such route" },
    });
  });

  it("answers a failing handler with 500", async () => {
    expect(await call("GET", "/broken")).toEqual({
      status: 500,
      type: "application/json",
      body: { error: "Internal error" },
    });
  });
});
