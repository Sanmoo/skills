// A minimal router over node:http. Routes are "METHOD /path/:param" keys; the
// composition root decides which ones the deliverable ships.
import { createServer, type IncomingMessage, type Server } from "node:http";
import type { Handler, Response } from "./handlers.js";

export type Routes = Readonly<Record<string, Handler>>;

interface Match {
  readonly handler: Handler;
  readonly params: Record<string, string>;
}

export function match(routes: Routes, method: string, path: string): Match | undefined {
  const segments = path.split("/").filter(Boolean);
  for (const [key, handler] of Object.entries(routes)) {
    const [routeMethod, routePath = ""] = key.split(" ");
    const pattern = routePath.split("/").filter(Boolean);
    if (routeMethod !== method || pattern.length !== segments.length) continue;
    const params: Record<string, string> = {};
    const matches = pattern.every((part, i) => {
      const segment = segments[i] ?? "";
      if (part.startsWith(":")) {
        params[part.slice(1)] = decodeURIComponent(segment);
        return true;
      }
      return part === segment;
    });
    if (matches) return { handler, params };
  }
  return undefined;
}

async function readBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  const text = Buffer.concat(chunks).toString("utf8");
  if (text.length === 0) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

export function serve(routes: Routes): Server {
  return createServer((request, response) => {
    const send = ({ status, body }: Response) => {
      response.writeHead(status, { "content-type": "application/json" });
      response.end(JSON.stringify(body));
    };
    const url = new URL(request.url ?? "/", "http://localhost");
    const found = match(routes, request.method ?? "GET", url.pathname);
    if (found === undefined) {
      send({ status: 404, body: { error: "No such route" } });
      return;
    }
    readBody(request)
      .then((body) => found.handler({ params: found.params, body }))
      .then(send)
      .catch((error: unknown) => {
        console.error(error);
        send({ status: 500, body: { error: "Internal error" } });
      });
  });
}
