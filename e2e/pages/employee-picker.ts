import type { Locator, Page } from '@playwright/test';

/** The "Choose a colleague" dialog with its grid. */
export class EmployeePicker {
  readonly openButton: Locator;
  readonly clearButton: Locator;
  readonly dialog: Locator;
  readonly nameFilter: Locator;
  readonly cancel: Locator;

  constructor(page: Page) {
    this.openButton = page.getByTestId('picker-open');
    this.clearButton = page.getByTestId('picker-clear');
    this.dialog = page.getByRole('dialog', { name: 'Choose a colleague' });
    this.nameFilter = this.dialog.getByLabel('Filter colleagues by name');
    this.cancel = page.getByTestId('picker-cancel');
  }

  /** A cell of the grid by its exact text, e.g. an employee's name. */
  cell(text: string) { return this.dialog.getByRole('gridcell', { name: text, exact: true }); }
}
