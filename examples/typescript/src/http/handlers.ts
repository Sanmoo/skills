// The delivery root's request handlers. They translate HTTP requests into
// calls on each context's public interface; they hold no domain rule.
import { BookTitleRequired, type CatalogService } from "../catalog/index.js";
import { BorrowerRequired, type LendingService } from "../lending/index.js";

export interface Request {
  readonly params: Readonly<Record<string, string>>;
  readonly body: unknown;
}

export interface Response {
  readonly status: number;
  readonly body: unknown;
}

export type Handler = (request: Request) => Promise<Response>;

function field(body: unknown, name: string): string {
  if (typeof body !== "object" || body === null) return "";
  const value = (body as Record<string, unknown>)[name];
  return typeof value === "string" ? value : "";
}

function param(request: Request, name: string): string {
  return request.params[name] ?? "";
}

async function rejectingInvalid(action: () => Promise<Response>): Promise<Response> {
  try {
    return await action();
  } catch (error) {
    if (error instanceof BookTitleRequired || error instanceof BorrowerRequired) {
      return { status: 400, body: { error: error.message } };
    }
    throw error;
  }
}

export function catalogHandlers(catalog: CatalogService) {
  return {
    registerBook: (request: Request) =>
      rejectingInvalid(async () => ({
        status: 201,
        body: await catalog.register(field(request.body, "title")),
      })),
    findBook: async (request: Request): Promise<Response> => {
      const book = await catalog.find(param(request, "id"));
      return book === undefined
        ? { status: 404, body: { error: "Book not found" } }
        : { status: 200, body: book };
    },
  };
}

export function lendingHandlers(lending: LendingService) {
  return {
    takeOnLoan: (request: Request) =>
      rejectingInvalid(async () => {
        const result = await lending.lend(
          field(request.body, "bookId"),
          field(request.body, "borrower"),
        );
        return result.kind === "loaned"
          ? { status: 201, body: result.loan }
          : { status: 404, body: { error: "Book not found" } };
      }),
    consultLoan: async (request: Request): Promise<Response> => {
      const loan = await lending.consult(param(request, "id"));
      return loan === undefined
        ? { status: 404, body: { error: "Loan not found" } }
        : { status: 200, body: loan };
    },
    recordReturn: async (request: Request): Promise<Response> => {
      const result = await lending.recordReturn(param(request, "id"));
      switch (result.kind) {
        case "returned":
          return { status: 200, body: result.loan };
        case "loan-not-found":
          return { status: 404, body: { error: "Loan not found" } };
        case "already-returned":
          return { status: 409, body: { error: "Return already recorded" } };
      }
    },
  };
}
