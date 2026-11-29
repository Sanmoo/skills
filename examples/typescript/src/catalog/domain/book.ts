export interface Book {
  readonly id: string;
  readonly title: string;
}

export class BookTitleRequired extends Error {
  constructor() {
    super("A Book needs a title to be registered in the Catalog");
    this.name = "BookTitleRequired";
  }
}

export function registerBook(id: string, title: string): Book {
  const trimmed = title.trim();
  if (trimmed.length === 0) throw new BookTitleRequired();
  return { id, title: trimmed };
}
