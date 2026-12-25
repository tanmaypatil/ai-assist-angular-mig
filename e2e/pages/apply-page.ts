import type { Locator, Page } from '@playwright/test';
import { EmployeePicker } from './employee-picker';
import { Pager } from './pager';
import { idsAfterPrefix } from './test-ids';
import { appUrl } from '../support/urls';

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
  readonly fromMessage: Locator;
  readonly fromCalendarButton: Locator;
  readonly handOverTo: Locator;
  readonly picker: EmployeePicker;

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
    this.fromMessage = page.getByTestId('apply-from-message');
    this.fromCalendarButton = page.getByTestId('apply-from-calendar');
    this.handOverTo = page.getByTestId('picker-value');
    this.picker = new EmployeePicker(page);
  }

  async open(query = '') { await this.page.goto(appUrl('/apply' + query)); }

  /** past | range | reason | balance | overlap */
  error(kind: 'past' | 'range' | 'reason' | 'balance' | 'overlap' | 'weekend') { return this.page.getByTestId(`apply-error-${kind}`); }

  /** Fills the form; dates as YYYY-MM-DD. The dates are typed, never clicked in the calendar popup:
   *  typing works with any date picker, so these tests survive a change of widget. */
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
  /** Leave IDs in My requests on the current page, top to bottom, e.g. ['L047', 'L046', ...]. */
  rowIds() {
    // Only table rows ('tr'): the date links inside them have test IDs starting with "my-request-" too.
    return idsAfterPrefix(this.page, 'my-request-', 'tr');
  }

  /** The leave ID in the top row, e.g. 'L051'. */
  async firstRowId() {
    const ids = await this.rowIds();
    return ids[0];
  }

  /** The buttons at the bottom of the calendar popup. */
  popupButton(name: 'Today' | 'Clear' | 'Done') { return this.page.getByRole('button', { name, exact: true }); }

  /**
   * A day of the current month in the open calendar popup, e.g. 10 for 10 March.
   * Date pickers label their days differently: "10" (ui-bootstrap) or "10 March 2026" (Angular
   * Material). Both are accepted, so A12 works on both apps.
   */
  calendarDay(day: number) {
    const dayAlone = `0?${day}`;
    const dayWithMonth = `${day} March 2026`;
    return this.page.getByRole('gridcell')
      .getByRole('button', { name: new RegExp(`^(${dayAlone}|${dayWithMonth})$`) })
      .first();   // ui-bootstrap also shows the first days of April
  }
}
