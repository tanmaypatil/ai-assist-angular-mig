import { test, expect } from '../support/fixtures';

// Three kinds of check are used in these tests:
//   await expect(<something on screen>).toHaveText(...)   WAITS: re-checks until true (up to 5 seconds),
//                                                         because the page updates in the background.
//   await expect.poll(() => <function>).toEqual(...)      WAITS: re-runs the function until its result matches.
//   expect(<value already fetched>, '<message>').toBe(...) checks ONCE. Used only for data fetched from the
//                                                         API, and only AFTER a screen check that waited,
//                                                         so the server has already saved the change.

// Employee search and profiles. 16 employees: E1001 to E1016, two teams of 8.

test.describe('Employee search', { tag: '@search' }, () => {
  test('S1 a valid ID opens the profile with team, supervisor and balances', async ({ employeesPage, profilePage, page }) => {
    await employeesPage.open();
    await employeesPage.search('E1004');

    await expect(page).toHaveURL(/\/employees\/E1004$/);
    await expect(profilePage.profile).toBeVisible();
    await expect(page.getByTestId('page-title')).toContainText('Rahul Verma');
    await expect(profilePage.team).toHaveText('Platform');
    await expect(profilePage.supervisor).toHaveText('Anita Rao');
    await expect(profilePage.balance('annual')).toHaveText('15');
    await expect(profilePage.balance('sick')).toHaveText('8');
    await expect(profilePage.balance('casual')).toHaveText('5');
  });

  test('S1b the search trims and upper-cases the ID', async ({ employeesPage, page }) => {
    await employeesPage.open();
    await employeesPage.search('  e1004 ');

    await expect(page).toHaveURL(/\/employees\/E1004$/);
  });

  test('S2 an unknown ID shows No employee found', async ({ employeesPage, profilePage, shell }) => {
    await employeesPage.open();
    await employeesPage.search('E9999');

    await expect(profilePage.notFound).toBeVisible();
    await expect(profilePage.notFoundId).toHaveText('E9999');
    await expect(shell.errorBanner).toHaveCount(0);   // an expected 404 is not an error
  });

  test('S3 a malformed ID shows a format error and stays on the page', async ({ employeesPage, page }) => {
    await employeesPage.open();
    await employeesPage.search('X12');

    await expect(employeesPage.formatError).toHaveText('Enter an employee ID like E1003.');
    await expect(page).toHaveURL(/\/employees$/);
  });

  test('S4 a deep link to a profile loads directly', async ({ profilePage, page }) => {
    await profilePage.open('E1003');

    await expect(page.getByTestId('page-title')).toContainText('Priya Sharma');
    await expect(profilePage.leaves.locator('li')).toHaveCount(5);
  });

  test('S5 the employee list shows everyone, 5 per page, filterable by team', async ({ employeesPage }) => {
    await employeesPage.open();
    await expect(employeesPage.pager.summary).toHaveText('Showing 1–5 of 16');

    await employeesPage.teamFilter.selectOption('Payments');

    await expect(employeesPage.pager.summary).toHaveText('Showing 1–5 of 8');
    await expect(employeesPage.rows.first()).toContainText('Vikram Mehta');   // the team includes its supervisor, E1002
  });
});
