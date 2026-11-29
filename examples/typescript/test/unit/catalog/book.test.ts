import { describe, expect, it } from "vitest";
import { BookTitleRequired, registerBook } from "../../../src/catalog/domain/book.js";

describe("Book", () => {
  it("is registered with its title, trimmed", () => {
    expect(registerBook("book-1", "  The Dispossessed ")).toEqual({
      id: "book-1",
      title: "The Dispossessed",
    });
  });

  it("needs a title", () => {
    expect(() => registerBook("book-1", "  ")).toThrow(BookTitleRequired);
    expect(() => registerBook("book-1", "")).toThrow(
      "A Book needs a title to be registered in the Catalog",
    );
    expect(new BookTitleRequired().name).toBe("BookTitleRequired");
  });
});
