import { registerBook, type Book } from "../domain/book.js";

export interface BookRepository {
  save(book: Book): Promise<void>;
  findById(id: string): Promise<Book | undefined>;
}

export class CatalogService {
  constructor(
    private readonly books: BookRepository,
    private readonly newId: () => string,
  ) {}

  async register(title: string): Promise<Book> {
    const book = registerBook(this.newId(), title);
    await this.books.save(book);
    return book;
  }

  find(id: string): Promise<Book | undefined> {
    return this.books.findById(id);
  }
}
