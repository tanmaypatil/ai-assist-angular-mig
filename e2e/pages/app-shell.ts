import type { Locator, Page } from '@playwright/test';

/** Everything around the page content: user switcher, left menu, breadcrumbs, recent actions, error banner. */
export class AppShell {
  readonly userSwitcher: Locator;
  readonly sideNav: Locator;
  readonly navToggle: Locator;
  readonly breadcrumbs: Locator;
  readonly currentCrumb: Locator;
  readonly recentActions: Locator;
  readonly recentActionItems: Locator;
  readonly recentActionsEmpty: Locator;
  readonly approvalsBadge: Locator;
  readonly errorBanner: Locator;
  readonly pageTitle: Locator;

  constructor(private page: Page) {
    this.userSwitcher = page.getByTestId('user-switcher');
    this.sideNav = page.getByTestId('side-nav');
    this.navToggle = page.getByTestId('nav-toggle');
    this.breadcrumbs = page.getByTestId('breadcrumbs');
    this.currentCrumb = page.getByTestId('crumb-current');
    this.recentActions = page.getByTestId('recent-actions');
    this.recentActionItems = page.getByTestId('recent-action');
    this.recentActionsEmpty = page.getByTestId('recent-actions-empty');
    this.approvalsBadge = page.getByTestId('nav-approvals-badge');
    this.errorBanner = page.getByTestId('error-banner');
    this.pageTitle = page.getByTestId('page-title');
  }

  /** Menu link by name. The last three are shown to supervisors only. */
  navLink(name: 'apply' | 'employees' | 'calendar' | 'approvals' | 'leave-types' | 'organisation') { return this.page.getByTestId(`nav-${name}`); }

  crumb(index: number) { return this.page.getByTestId(`crumb-${index}`); }

  async signInAs(employeeId: string) {
    await this.userSwitcher.selectOption(employeeId);
  }
}
