import type { Locator, Page } from '@playwright/test';
import { Pager } from './pager';

export class ApprovalsPage {
  readonly count: Locator;
  readonly table: Locator;
  readonly empty: Locator;
  readonly rows: Locator;
  readonly rejectComment: Locator;
  readonly rejectConfirm: Locator;
  readonly rejectError: Locator;
  readonly pager: Pager;

  constructor(private page: Page) {
    this.count = page.getByTestId('approvals-count');
    this.table = page.getByTestId('approvals-table');
    this.empty = page.getByTestId('approvals-empty');
    this.rows = page.locator('[data-testid^="approval-row-"]');
    this.rejectComment = page.getByTestId('reject-comment');
    this.rejectConfirm = page.getByTestId('reject-confirm');
    this.rejectError = page.getByTestId('reject-error');
    this.pager = new Pager(page, 'approvals-pager');
  }

  async open(query = '') { await this.page.goto('/approvals' + query); }

  row(id: string) { return this.page.getByTestId(`approval-row-${id}`); }
  employeeLink(id: string) { return this.page.getByTestId(`approval-employee-${id}`); }
  approveButton(id: string) { return this.page.getByTestId(`approve-${id}`); }
  rejectButton(id: string) { return this.page.getByTestId(`reject-${id}`); }
  approveError(id: string) { return this.page.getByTestId(`approve-error-${id}`); }

  /** Leave IDs on the current page, top to bottom. */
  async rowIds() {
    const ids = await this.rows.evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!.replace('approval-row-', '')));
    return ids;
  }

  async reject(id: string, comment: string) {
    await this.rejectButton(id).click();
    await this.rejectComment.fill(comment);
    await this.rejectConfirm.click();
  }
}
