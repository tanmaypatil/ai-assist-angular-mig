import type { Locator, Page } from '@playwright/test';
import { elementsWithTestIdStartingWith } from './test-ids';
import { appUrl } from '../support/urls';

export class EmployeesPage {
  readonly searchInput: Locator;
  readonly searchButton: Locator;
  readonly formatError: Locator;
  readonly teamFilter: Locator;
  readonly list: Locator;
  readonly rows: Locator;
  readonly summary: Locator;
  readonly nameFilter: Locator;
  readonly filtersButton: Locator;

  constructor(private page: Page) {
    this.searchInput = page.getByTestId('employee-search-input');
    this.searchButton = page.getByTestId('employee-search-submit');
    this.formatError = page.getByTestId('employee-search-format-error');
    this.teamFilter = page.getByTestId('employee-team-filter');
    this.list = page.getByTestId('employee-list');
    this.rows = elementsWithTestIdStartingWith(page, 'employee-row-');
    this.summary = page.getByTestId('employees-summary');      // "Showing 20 of 48"
    this.nameFilter = page.getByLabel('Filter by name');
    this.filtersButton = page.getByTestId('toggle-filters');
  }

  async open(query = '') { await this.page.goto(appUrl('/employees' + query)); }

  async search(id: string) {
    await this.searchInput.fill(id);
    await this.searchButton.click();
  }

  /** Scrolls the list down with the mouse wheel, as a user would, so more rows are loaded. */
  async scrollDown() {
    await this.list.hover();
    await this.page.mouse.wheel(0, 2000);
  }

  row(id: string) { return this.page.getByTestId(`employee-row-${id}`); }
  link(id: string) { return this.page.getByTestId(`employee-link-${id}`); }
}
