import { test, expect } from '../support/fixtures';

// Three kinds of check are used in these tests:
//   await expect(<something on screen>).toHaveText(...)   WAITS: re-checks until true (up to 5 seconds),
//                                                         because the page updates in the background.
//   await expect.poll(() => <function>).toEqual(...)      WAITS: re-runs the function until its result matches.
//   expect(<value already fetched>, '<message>').toBe(...) checks ONCE. Used only for data fetched from the
//                                                         API, and only AFTER a screen check that waited,
//                                                         so the server has already saved the change.

// Employee search and profiles. 48 employees: E1001 to E1048, six teams of 8.
// The list is a grid that loads 20 rows at a time as you scroll.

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

  test('S5 the employee list shows the first 20 of everyone, filterable by team', async ({ employeesPage, page }) => {
    await employeesPage.open();
    await expect(employeesPage.summary).toHaveText('Showing 20 of 48');

    await employeesPage.teamFilter.selectOption('Payments');

    await expect(page).toHaveURL(/\/employees\?team=Payments$/);
    await expect(employeesPage.summary).toHaveText('Showing 8 of 8');
    await expect(employeesPage.rows.first()).toContainText('Vikram Mehta');   // the team includes its supervisor, E1002
  });

  test('S6 scrolling down loads the next rows until everyone is loaded', async ({ employeesPage }) => {
    await employeesPage.open();
    await expect(employeesPage.summary).toHaveText('Showing 20 of 48');
    await expect(employeesPage.link('E1048')).toHaveCount(0);

    await employeesPage.scrollDown();
    await expect(employeesPage.summary).toHaveText('Showing 40 of 48');
    await employeesPage.scrollDown();
    await expect(employeesPage.summary).toHaveText('Showing 48 of 48');
    await employeesPage.scrollDown();

    await expect(employeesPage.link('E1048')).toBeVisible();   // Vivek Anand, the last one
  });

  test('S7 the name filter is sent to the server and finds people not loaded yet', async ({ employeesPage, page }) => {
    await employeesPage.open();
    await expect(employeesPage.summary).toHaveText('Showing 20 of 48');

    const filteredRequestArrives = page.waitForRequest((request) => request.url().includes('name_like=kulkarni'));
    await employeesPage.nameFilter.fill('kulkarni');
    await filteredRequestArrives;

    await expect(employeesPage.summary).toHaveText('Showing 2 of 2');
    await expect(employeesPage.link('E1015')).toHaveText('Ananya Kulkarni');
    await expect(employeesPage.link('E1046')).toHaveText('Sameer Kulkarni');   // row 46: was not loaded
  });

  test('S8 the Filters button hides and shows the filter panel', async ({ employeesPage }) => {
    await employeesPage.open();
    await expect(employeesPage.teamFilter).toBeVisible();

    await employeesPage.filtersButton.click();
    await expect(employeesPage.teamFilter).toBeHidden();
    await expect(employeesPage.filtersButton).toHaveAttribute('aria-expanded', 'false');

    await employeesPage.filtersButton.click();
    await expect(employeesPage.teamFilter).toBeVisible();
  });
});
