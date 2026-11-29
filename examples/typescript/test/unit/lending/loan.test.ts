import { describe, expect, it } from "vitest";
import {
  addDays,
  BorrowerRequired,
  isOpen,
  isOverdue,
  LOAN_PERIOD_DAYS,
  LoanAlreadyReturned,
  recordReturn,
  takeOnLoan,
} from "../../../src/lending/domain/loan.js";

describe("Loan", () => {
  const loan = takeOnLoan("loan-1", "book-1", "  Ada ", "2026-01-10");

  it("is made to a Borrower for the lending policy's period", () => {
    expect(loan).toEqual({
      id: "loan-1",
      bookId: "book-1",
      borrower: "Ada",
      loanedOn: "2026-01-10",
      dueDate: "2026-01-31",
      returnedOn: undefined,
    });
    expect(LOAN_PERIOD_DAYS).toBe(21);
  });

  it("refuses a Loan without a Borrower", () => {
    expect(() => takeOnLoan("loan-2", "book-1", "   ", "2026-01-10")).toThrow(BorrowerRequired);
    expect(() => takeOnLoan("loan-2", "book-1", "", "2026-01-10")).toThrow(
      "A Loan is made to a Borrower",
    );
  });

  it("stays open until its Return is recorded", () => {
    expect(isOpen(loan)).toBe(true);
    const returned = recordReturn(loan, "2026-01-20");
    expect(returned.returnedOn).toBe("2026-01-20");
    expect(isOpen(returned)).toBe(false);
    expect(isOpen(loan)).toBe(true);
  });

  it("records its Return only once", () => {
    const returned = recordReturn(loan, "2026-01-20");
    expect(() => recordReturn(returned, "2026-01-21")).toThrow(LoanAlreadyReturned);
    expect(() => recordReturn(returned, "2026-01-21")).toThrow(
      "The Return of Loan loan-1 is already recorded",
    );
  });

  it("is Overdue only once its Due Date has passed without a Return", () => {
    expect(isOverdue(loan, "2026-01-30")).toBe(false);
    expect(isOverdue(loan, "2026-01-31")).toBe(false);
    expect(isOverdue(loan, "2026-02-01")).toBe(true);
    expect(isOverdue(recordReturn(loan, "2026-01-20"), "2026-02-01")).toBe(false);
  });

  it("counts whole calendar days across month and year ends", () => {
    expect(addDays("2026-12-25", 21)).toBe("2027-01-15");
    expect(addDays("2028-02-20", 10)).toBe("2028-03-01");
  });

  it("names its errors", () => {
    expect(new BorrowerRequired().name).toBe("BorrowerRequired");
    expect(new LoanAlreadyReturned("x").name).toBe("LoanAlreadyReturned");
  });
});
