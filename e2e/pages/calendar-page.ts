import type { Locator, Page } from '@playwright/test';
import { elementsWithTestIdStartingWith, idsAfterPrefix } from './test-ids';
import { appUrl } from '../support/urls';

export class CalendarPage {
  readonly grid: Locator;
  readonly monthLabel: Locator;
  readonly previous: Locator;
  readonly next: Locator;
  readonly teamFilter: Locator;
  readonly chips: Locator;
  readonly details: Locator;
  readonly closeDetails: Locator;
  readonly filterPanelHeading: Locator;

  constructor(private page: Page) {
    this.grid = page.getByTestId('calendar-grid');
    this.monthLabel = page.getByTestId('calendar-month-label');
    this.previous = page.getByTestId('calendar-prev');
    this.next = page.getByTestId('calendar-next');
    this.teamFilter = page.getByTestId('calendar-team-filter');
    this.chips = elementsWithTestIdStartingWith(page, 'leave-chip-');
    this.details = page.getByTestId('leave-details');
    this.closeDetails = page.getByTestId('details-close');
    this.filterPanelHeading = page.getByRole('button', { name: 'Team filter and legend' });
  }

  async open(query = '') { await this.page.goto(appUrl('/calendar' + query)); }

  day(isoDate: string) { return this.page.getByTestId(`calendar-day-${isoDate}`); }
  /** All chips of one request (a request spanning 3 days has 3 chips). */
  chip(leaveId: string) { return this.page.getByTestId(`leave-chip-${leaveId}`); }
  detail(field: 'employee' | 'type' | 'dates' | 'days' | 'reason' | 'hand-over') { return this.page.getByTestId(`details-${field}`); }

  /**
   * The leave requests shown on the calendar, each ID once, sorted: e.g. ['L017', 'L018', ...].
   * A request spanning 3 days has 3 chips, so duplicates are removed.
   */
  async leaveIds() {
    const idOfEveryChip = await idsAfterPrefix(this.page, 'leave-chip-');
    const eachIdOnce = Array.from(new Set(idOfEveryChip));
    return eachIdOnce.sort();
  }
}
