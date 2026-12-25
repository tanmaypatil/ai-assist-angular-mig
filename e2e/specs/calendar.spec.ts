import { test, expect } from '../support/fixtures';

// Three kinds of check are used in these tests:
//   await expect(<something on screen>).toHaveText(...)   WAITS: re-checks until true (up to 5 seconds),
//                                                         because the page updates in the background.
//   await expect.poll(() => <function>).toEqual(...)      WAITS: re-runs the function until its result matches.
//   expect(<value already fetched>, '<message>').toBe(...) checks ONCE. Used only for data fetched from the
//                                                         API, and only AFTER a screen check that waited,
//                                                         so the server has already saved the change.

// Leave calendar. March 2026 shows 15 Pending or Approved requests from both teams.

const MARCH_ALL = ['L017', 'L018', 'L019', 'L029', 'L030', 'L032', 'L035', 'L037', 'L041', 'L042', 'L043', 'L045', 'L046', 'L047', 'L049'];
const MARCH_PLATFORM = ['L017', 'L018', 'L029', 'L035', 'L041', 'L042', 'L045', 'L046', 'L047'];

test.describe('Leave calendar', { tag: '@calendar' }, () => {
  test('C1 opens on the current month with its requests, coloured by status', async ({ calendarPage }) => {
    await calendarPage.open();

    await expect(calendarPage.monthLabel).toHaveText('March 2026');
    await expect.poll(() => calendarPage.leaveIds()).toEqual(MARCH_ALL);
    await expect(calendarPage.chip('L047')).toHaveAttribute('data-status', 'Approved');
    await expect(calendarPage.chip('L017').first()).toHaveAttribute('data-status', 'Pending');
    // a request spanning several days has a chip on each day
    await expect(calendarPage.chip('L045')).toHaveCount(3);
    await expect(calendarPage.day('2026-03-16').getByTestId('leave-chip-L045')).toBeVisible();
  });

  test('C1b weekends are shaded and cancelled or rejected requests are hidden', async ({ calendarPage }) => {
    await calendarPage.open('?month=2026-02');

    await expect(calendarPage.day('2026-02-07')).toHaveAttribute('data-weekend', 'true');
    await expect(calendarPage.day('2026-02-06')).toHaveAttribute('data-weekend', 'false');
    await expect(calendarPage.chip('L001')).toHaveCount(0);   // Rejected
    await expect(calendarPage.chip('L003')).toHaveCount(0);   // Cancelled
  });

  test('C2 next and previous month', async ({ calendarPage, page }) => {
    await calendarPage.open();
    await calendarPage.next.click();

    await expect(calendarPage.monthLabel).toHaveText('April 2026');
    await expect(page).toHaveURL(/month=2026-04/);

    await calendarPage.previous.click();
    await calendarPage.previous.click();
    await expect(calendarPage.monthLabel).toHaveText('February 2026');
  });

  test('C3 the team filter hides the other team', async ({ calendarPage, page }) => {
    await calendarPage.open();
    await calendarPage.teamFilter.selectOption('Platform');

    await expect(page).toHaveURL(/team=Platform/);
    await expect.poll(() => calendarPage.leaveIds()).toEqual(MARCH_PLATFORM);
  });

  test('C4 clicking a chip shows the request details', async ({ calendarPage }) => {
    await calendarPage.open();
    await calendarPage.chip('L030').first().click();

    await expect(calendarPage.details).toBeVisible();
    await expect(calendarPage.detail('employee')).toHaveText('Divya Menon');
    await expect(calendarPage.detail('dates')).toHaveText('11 Mar 2026 – 13 Mar 2026');
    await expect(calendarPage.detail('days')).toHaveText('3');

    await calendarPage.closeDetails.click();
    await expect(calendarPage.details).toHaveCount(0);
  });

  test('C5b the Space and Enter keys open and close the filter panel', async ({ calendarPage }) => {
    await calendarPage.open();
    await calendarPage.filterPanelHeading.press('Space');
    await expect(calendarPage.teamFilter).toBeHidden();

    await calendarPage.filterPanelHeading.press('Enter');
    await expect(calendarPage.teamFilter).toBeVisible();
  });

  test('C5 the filter panel closes and opens, and keeps the chosen team', async ({ calendarPage }) => {
    await calendarPage.open();
    await calendarPage.teamFilter.selectOption('Platform');
    await expect.poll(() => calendarPage.leaveIds()).toEqual(MARCH_PLATFORM);

    await calendarPage.filterPanelHeading.click();
    await expect(calendarPage.teamFilter).toBeHidden();
    await calendarPage.filterPanelHeading.click();

    await expect(calendarPage.teamFilter).toBeVisible();
    await expect(calendarPage.teamFilter).toHaveValue('Platform');
  });

  test('C6 the details show who takes over, only when someone was chosen', async ({ calendarPage, api }) => {
    await api.patch('/leaves/L030', { handOverTo: 'E1012' });
    await calendarPage.open();
    await calendarPage.chip('L030').first().click();
    await expect(calendarPage.detail('hand-over')).toHaveText('Karan Malhotra');

    await calendarPage.chip('L047').click();
    await expect(calendarPage.details).toContainText('Request L047');
    await expect(calendarPage.detail('hand-over')).toHaveCount(0);
  });
});
