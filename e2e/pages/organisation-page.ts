import type { Locator, Page } from '@playwright/test';
import { idsAfterPrefix } from './test-ids';
import { appUrl } from '../support/urls';

/** Admin > Organisation: a tree of departments, teams and people. */
export class OrganisationPage {
  readonly expandAll: Locator;
  readonly collapseAll: Locator;
  readonly headingToggle: Locator;      // the + or - in the heading

  constructor(private page: Page) {
    this.expandAll = page.getByTestId('org-expand-all');
    this.collapseAll = page.getByTestId('org-collapse-all');
    this.headingToggle = page.getByTestId('org-toggle-all');
  }

  async open() { await this.page.goto(appUrl('/admin/organisation')); }

  /** The + or - button of a department or team, e.g. 'Banking'. */
  toggle(name: string) { return this.page.getByTestId(`toggle-${name}`); }
  row(id: string) { return this.page.getByTestId(`org-row-${id}`); }
  personLink(employeeId: string) { return this.page.getByTestId(`org-link-${employeeId}`); }

  /** The rows shown, top to bottom, e.g. ['Banking', 'Control', 'Technology']. */
  rowIds() { return idsAfterPrefix(this.page, 'org-row-'); }
}
