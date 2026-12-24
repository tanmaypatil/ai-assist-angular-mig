import type { Locator, Page } from '@playwright/test';
import { Pager } from './pager';
import { elementsWithTestIdStartingWith } from './test-ids';
import { appUrl } from '../support/urls';

export class EmployeesPage {
  readonly searchInput: Locator;
  readonly searchButton: Locator;
  readonly formatError: Locator;
  readonly teamFilter: Locator;
  readonly list: Locator;
  readonly rows: Locator;
  readonly pager: Pager;

  constructor(private page: Page) {
    this.searchInput = page.getByTestId('employee-search-input');
    this.searchButton = page.getByTestId('employee-search-submit');
    this.formatError = page.getByTestId('employee-search-format-error');
    this.teamFilter = page.getByTestId('employee-team-filter');
    this.list = page.getByTestId('employee-list');
    this.rows = elementsWithTestIdStartingWith(page, 'employee-row-');
    this.pager = new Pager(page, 'employees-pager');
  }

  async open(query = '') { await this.page.goto(appUrl('/employees' + query)); }

  async search(id: string) {
    await this.searchInput.fill(id);
    await this.searchButton.click();
  }

  link(id: string) { return this.page.getByTestId(`employee-link-${id}`); }
}
