import type { Locator, Page } from '@playwright/test';
import { Pager } from './pager';

export type LeaveForm = { type?: 'Annual' | 'Sick' | 'Casual'; from: string; to: string; reason: string };

export class ApplyPage {
  readonly type: Locator;
  readonly from: Locator;
  readonly to: Locator;
  readonly reason: Locator;
  readonly balance: Locator;
  readonly workingDays: Locator;
  readonly submit: Locator;
  readonly success: Locator;
  readonly managerNote: Locator;
  readonly myRequests: Locator;
  readonly myRequestsEmpty: Locator;
  readonly pager: Pager;

  constructor(private page: Page) {
    this.type = page.getByTestId('apply-type');
    this.from = page.getByTestId('apply-from');
    this.to = page.getByTestId('apply-to');
    this.reason = page.getByTestId('apply-reason');
    this.balance = page.getByTestId('apply-balance');
    this.workingDays = page.getByTestId('apply-working-days');
    this.submit = page.getByTestId('apply-submit');
    this.success = page.getByTestId('apply-success');
    this.managerNote = page.getByTestId('apply-manager-note');
    this.myRequests = page.getByTestId('my-requests');
    this.myRequestsEmpty = page.getByTestId('my-requests-empty');
    this.pager = new Pager(page, 'my-requests-pager');
  }

  async open(query = '') { await this.page.goto('/apply' + query); }

  /** past | range | reason | balance | overlap */
  error(kind: 'past' | 'range' | 'reason' | 'balance' | 'overlap') { return this.page.getByTestId(`apply-error-${kind}`); }

  /** Fills the form; dates as YYYY-MM-DD. */
  async fill(form: LeaveForm) {
    if (form.type) { await this.type.selectOption(form.type); }
    await this.from.fill(form.from);
    await this.to.fill(form.to);
    await this.reason.fill(form.reason);
  }

  async applyFor(form: LeaveForm) {
    await this.fill(form);
    await this.submit.click();
  }

  request(id: string) { return this.page.getByTestId(`my-request-${id}`); }
  requestLink(id: string) { return this.page.getByTestId(`my-request-link-${id}`); }
  cancelButton(id: string) { return this.page.getByTestId(`cancel-${id}`); }
  /** IDs of the rows on the current page of My requests, top to bottom. */
  rowIds() {
    return this.page.locator('tr[data-testid^="my-request-"]')
      .evaluateAll((rows) => rows.map((r) => r.getAttribute('data-testid')!.replace('my-request-', '')));
  }
}
