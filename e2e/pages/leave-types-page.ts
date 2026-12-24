import type { Locator, Page } from '@playwright/test';
import { appUrl } from '../support/urls';

/** Admin > Leave types: a grid edited in place. */
export class LeaveTypesPage {
  readonly save: Locator;
  readonly discard: Locator;
  readonly message: Locator;

  constructor(private page: Page) {
    this.save = page.getByTestId('leave-types-save');
    this.discard = page.getByTestId('leave-types-discard');
    this.message = page.getByTestId('leave-types-message');
  }

  async open() { await this.page.goto(appUrl('/admin/leave-types')); }

  row(id: string) { return this.page.getByTestId(`leave-type-row-${id}`); }
  cell(id: string, column: 'daysPerYear' | 'carryForward' | 'noticeDays' | 'description') {
    return this.page.getByTestId(`leave-type-${id}-${column}`);
  }
  error(id: string) { return this.page.getByTestId(`leave-type-error-${id}`); }

  /** Double-clicks a cell, types a new value and presses Enter. */
  async edit(id: string, column: 'daysPerYear' | 'carryForward' | 'noticeDays' | 'description', value: string) {
    await this.cell(id, column).dblclick();
    const editor = this.row(id).locator('input');
    await editor.fill(value);
    await editor.press('Enter');
  }
}
