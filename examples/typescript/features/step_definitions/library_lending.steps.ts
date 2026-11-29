// Delivery mechanics for the approved scenarios: HTTP requests, status codes
// and payload shapes stay here, out of the feature files.
import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import type { LendingWorld } from "../support/world.js";

const UNREGISTERED_BOOK = "00000000-0000-4000-8000-000000000000";

Given(
  "the Book {string} is registered in the Catalog",
  async function (this: LendingWorld, title: string) {
    const { status, body } = await this.call("POST", "/catalog/books", { title });
    assert.equal(status, 201);
    this.bookIds.set(title, String(body["id"]));
  },
);

When(
  "the Borrower {string} takes {string} on Loan",
  async function (this: LendingWorld, borrower: string, title: string) {
    const bookId = this.bookIds.get(title);
    assert.ok(bookId, `"${title}" was not registered in this scenario`);
    const { status, body } = await this.call("POST", "/lending/loans", { bookId, borrower });
    assert.equal(status, 201);
    this.loanId = String(body["id"]);
  },
);

When(
  "the Borrower {string} tries to take {string} on Loan",
  async function (this: LendingWorld, borrower: string, title: string) {
    const bookId = this.bookIds.get(title) ?? UNREGISTERED_BOOK;
    await this.call("POST", "/lending/loans", { bookId, borrower });
  },
);

Then("the Loan can be consulted and is still open", async function (this: LendingWorld) {
  const { status, body } = await this.call("GET", `/lending/loans/${String(this.loanId)}`);
  assert.equal(status, 200);
  assert.equal(body["open"], true);
});

When("the Return of the Loan is recorded", async function (this: LendingWorld) {
  const { status } = await this.call("POST", `/lending/loans/${String(this.loanId)}/return`);
  assert.equal(status, 200);
});

Then(
  "a later consultation shows that the Loan has been returned",
  async function (this: LendingWorld) {
    const { status, body } = await this.call("GET", `/lending/loans/${String(this.loanId)}`);
    assert.equal(status, 200);
    assert.equal(body["open"], false);
    assert.equal(typeof body["returnedOn"], "string");
  },
);

Then("the Loan is refused because the Book was not found", function (this: LendingWorld) {
  assert.equal(this.last?.status, 404);
  assert.equal(this.last.body["error"], "Book not found");
});
