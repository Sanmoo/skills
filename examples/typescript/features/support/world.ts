import { setWorldConstructor, World } from "@cucumber/cucumber";

export interface HttpResult {
  readonly status: number;
  readonly body: Record<string, unknown>;
}

export class LendingWorld extends World {
  readonly bookIds = new Map<string, string>();
  loanId: string | undefined;
  last: HttpResult | undefined;

  async call(method: string, path: string, body?: unknown): Promise<HttpResult> {
    const baseUrl = process.env["E2E_BASE_URL"];
    if (baseUrl === undefined) throw new Error("the service is not running");
    const init: RequestInit = { method, headers: { "content-type": "application/json" } };
    if (body !== undefined) init.body = JSON.stringify(body);
    const response = await fetch(`${baseUrl}${path}`, init);
    this.last = {
      status: response.status,
      body: (await response.json()) as Record<string, unknown>,
    };
    return this.last;
  }
}

setWorldConstructor(LendingWorld);
