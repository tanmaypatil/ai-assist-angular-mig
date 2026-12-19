import type { Locator, Page } from '@playwright/test';

/** The shared pager: "Showing 6–10 of 23", Previous, page numbers, Next. */
export class Pager {
  readonly summary: Locator;
  readonly previous: Locator;
  readonly next: Locator;

  constructor(private page: Page, private id: string) {
    this.summary = page.getByTestId(`${id}-summary`);
    this.previous = page.getByTestId(`${id}-prev`);
    this.next = page.getByTestId(`${id}-next`);
  }

  pageButton(n: number) { return this.page.getByTestId(`${this.id}-page-${n}`); }
}
