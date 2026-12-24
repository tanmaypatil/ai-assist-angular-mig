import type { Locator, Page } from '@playwright/test';
import { appUrl } from '../support/urls';

export class ProfilePage {
  readonly profile: Locator;
  readonly notFound: Locator;
  readonly notFoundId: Locator;
  readonly team: Locator;
  readonly role: Locator;
  readonly supervisor: Locator;
  readonly leaves: Locator;

  constructor(private page: Page) {
    this.profile = page.getByTestId('employee-profile');
    this.notFound = page.getByTestId('employee-not-found');
    this.notFoundId = page.getByTestId('not-found-id');
    this.team = page.getByTestId('profile-team');
    this.role = page.getByTestId('profile-role');
    this.supervisor = page.getByTestId('profile-supervisor');
    this.leaves = page.getByTestId('profile-leaves');
  }

  async open(id: string) { await this.page.goto(appUrl(`/employees/${id}`)); }

  balance(type: 'annual' | 'sick' | 'casual') { return this.page.getByTestId(`balance-${type}`); }
  leaveLink(id: string) { return this.page.getByTestId(`profile-leave-link-${id}`); }
}
