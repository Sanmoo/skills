// Days are ISO calendar dates (YYYY-MM-DD): the lending policy counts whole
// days, never times of day.
export type Day = string;

export const LOAN_PERIOD_DAYS = 21;

export interface Loan {
  readonly id: string;
  readonly bookId: string;
  readonly borrower: string;
  readonly loanedOn: Day;
  readonly dueDate: Day;
  readonly returnedOn: Day | undefined;
}

export class BorrowerRequired extends Error {
  constructor() {
    super("A Loan is made to a Borrower");
    this.name = "BorrowerRequired";
  }
}

export class LoanAlreadyReturned extends Error {
  constructor(id: string) {
    super(`The Return of Loan ${id} is already recorded`);
    this.name = "LoanAlreadyReturned";
  }
}

export function addDays(day: Day, days: number): Day {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function takeOnLoan(id: string, bookId: string, borrower: string, today: Day): Loan {
  const name = borrower.trim();
  if (name.length === 0) throw new BorrowerRequired();
  return {
    id,
    bookId,
    borrower: name,
    loanedOn: today,
    dueDate: addDays(today, LOAN_PERIOD_DAYS),
    returnedOn: undefined,
  };
}

export function recordReturn(loan: Loan, today: Day): Loan {
  if (loan.returnedOn !== undefined) throw new LoanAlreadyReturned(loan.id);
  return { ...loan, returnedOn: today };
}

export function isOpen(loan: Loan): boolean {
  return loan.returnedOn === undefined;
}

export function isOverdue(loan: Loan, today: Day): boolean {
  return isOpen(loan) && today > loan.dueDate;
}
