import {
  isOpen,
  isOverdue,
  recordReturn,
  takeOnLoan,
  type Day,
  type Loan,
} from "../domain/loan.js";

export interface LoanRepository {
  save(loan: Loan): Promise<void>;
  findById(id: string): Promise<Loan | undefined>;
}

// What Lending needs from the Catalog: whether a Book is registered there.
export type BookLookup = (bookId: string) => Promise<boolean>;

export interface LoanView extends Loan {
  readonly open: boolean;
  readonly overdue: boolean;
}

export type LoanRequest = { kind: "loaned"; loan: LoanView } | { kind: "book-not-found" };

export type ReturnRequest =
  { kind: "returned"; loan: LoanView } | { kind: "loan-not-found" } | { kind: "already-returned" };

export class LendingService {
  constructor(
    private readonly loans: LoanRepository,
    private readonly bookIsRegistered: BookLookup,
    private readonly newId: () => string,
    private readonly today: () => Day,
  ) {}

  async lend(bookId: string, borrower: string): Promise<LoanRequest> {
    if (!(await this.bookIsRegistered(bookId))) return { kind: "book-not-found" };
    const loan = takeOnLoan(this.newId(), bookId, borrower, this.today());
    await this.loans.save(loan);
    return { kind: "loaned", loan: this.view(loan) };
  }

  async consult(id: string): Promise<LoanView | undefined> {
    const loan = await this.loans.findById(id);
    return loan === undefined ? undefined : this.view(loan);
  }

  async recordReturn(id: string): Promise<ReturnRequest> {
    const loan = await this.loans.findById(id);
    if (loan === undefined) return { kind: "loan-not-found" };
    if (!isOpen(loan)) return { kind: "already-returned" };
    const returned = recordReturn(loan, this.today());
    await this.loans.save(returned);
    return { kind: "returned", loan: this.view(returned) };
  }

  private view(loan: Loan): LoanView {
    return { ...loan, open: isOpen(loan), overdue: isOverdue(loan, this.today()) };
  }
}
