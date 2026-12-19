import type { Locator, Page } from '@playwright/test';

export class CalendarPage {
  readonly grid: Locator;
  readonly monthLabel: Locator;
  readonly previous: Locator;
  readonly next: Locator;
  readonly teamFilter: Locator;
  readonly chips: Locator;
  readonly details: Locator;
  readonly closeDetails: Locator;

  constructor(private page: Page) {
    this.grid = page.getByTestId('calendar-grid');
    this.monthLabel = page.getByTestId('calendar-month-label');
    this.previous = page.getByTestId('calendar-prev');
    this.next = page.getByTestId('calendar-next');
    this.teamFilter = page.getByTestId('calendar-team-filter');
    this.chips = page.locator('[data-testid^="leave-chip-"]');
    this.details = page.getByTestId('leave-details');
    this.closeDetails = page.getByTestId('details-close');
  }

  async open(query = '') { await this.page.goto('/calendar' + query); }

  day(isoDate: string) { return this.page.getByTestId(`calendar-day-${isoDate}`); }
  /** All chips of one request (a request spanning 3 days has 3 chips). */
  chip(leaveId: string) { return this.page.getByTestId(`leave-chip-${leaveId}`); }
  detail(field: 'employee' | 'type' | 'dates' | 'days' | 'reason') { return this.page.getByTestId(`details-${field}`); }

  /** Distinct leave IDs shown on the calendar. */
  async leaveIds() {
    const ids = await this.chips.evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!.replace('leave-chip-', '')));
    return [...new Set(ids)].sort();
  }
}
