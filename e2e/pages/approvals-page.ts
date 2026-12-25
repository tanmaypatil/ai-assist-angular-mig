import type { Locator, Page } from '@playwright/test';
import { Pager } from './pager';
import { elementsWithTestIdStartingWith, idsAfterPrefix } from './test-ids';
import { appUrl } from '../support/urls';

export class ApprovalsPage {
  readonly count: Locator;
  readonly table: Locator;
  readonly empty: Locator;
  readonly rows: Locator;
  readonly rejectComment: Locator;
  readonly rejectConfirm: Locator;
  readonly rejectError: Locator;
  readonly rejectDialog: Locator;
  readonly rejectCancel: Locator;
  readonly noMatch: Locator;
  readonly message: Locator;
  readonly approveSelected: Locator;
  readonly exportCsv: Locator;
  readonly resetColumns: Locator;
  readonly typeFilter: Locator;
  readonly employeeFilter: Locator;
  readonly tooltip: Locator;
  readonly pager: Pager;

  constructor(private page: Page) {
    this.count = page.getByTestId('approvals-count');
    this.table = page.getByTestId('approvals-table');
    this.empty = page.getByTestId('approvals-empty');
    this.rows = elementsWithTestIdStartingWith(page, 'approval-row-');
    this.rejectComment = page.getByTestId('reject-comment');
    this.rejectConfirm = page.getByTestId('reject-confirm');
    this.rejectError = page.getByTestId('reject-error');
    this.rejectDialog = page.getByRole('dialog', { name: /^Reject / });
    this.rejectCancel = page.getByTestId('reject-cancel');
    this.noMatch = page.getByTestId('approvals-no-match');
    this.message = page.getByTestId('approvals-message');
    this.approveSelected = page.getByTestId('approve-selected');
    this.exportCsv = page.getByTestId('export-csv');
    this.resetColumns = page.getByTestId('reset-columns');
    this.typeFilter = page.getByLabel('Filter by type');
    this.employeeFilter = page.getByLabel('Filter by employee');
    this.tooltip = page.getByRole('tooltip');
    this.pager = new Pager(page, 'approvals-pager');
  }

  async open(query = '') { await this.page.goto(appUrl('/approvals' + query)); }

  row(id: string) { return this.page.getByTestId(`approval-row-${id}`); }
  employeeLink(id: string) { return this.page.getByTestId(`approval-employee-${id}`); }
  approveButton(id: string) { return this.page.getByTestId(`approve-${id}`); }
  rejectButton(id: string) { return this.page.getByTestId(`reject-${id}`); }
  approveError(id: string) { return this.page.getByTestId(`approve-error-${id}`); }

  checkbox(id: string) { return this.page.getByRole('checkbox', { name: `Select ${id}` }); }
  /** The box in the grid's heading, for every request on this page. */
  get selectAll() { return this.page.getByRole('checkbox', { name: 'Select all' }); }
  /** The x inside a heading filter that has text. */
  get clearFilter() { return this.table.getByLabel('Remove Filter').filter({ visible: true }); }
  reason(id: string) { return this.page.getByTestId(`approval-reason-${id}`); }
  columnHeader(name: string) { return this.table.getByRole('columnheader', { name }); }
  /** Clicking a column title sorts by it: first ascending, then descending. */
  async sortBy(name: string) { await this.columnHeader(name).getByText(name, { exact: true }).click(); }

  /** Leave IDs on the current page, top to bottom, e.g. ['L048', 'L045', ...]. */
  rowIds() {
    return idsAfterPrefix(this.page, 'approval-row-');
  }

  /** The leave ID in the top row, e.g. 'L051'. */
  async firstRowId() {
    const ids = await this.rowIds();
    return ids[0];
  }

  async reject(id: string, comment: string) {
    await this.rejectButton(id).click();
    await this.rejectComment.fill(comment);
    await this.rejectConfirm.click();
  }
}
