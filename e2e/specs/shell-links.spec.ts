import { test, expect } from '../support/fixtures';
import { linkHref } from '../support/urls';

// Three kinds of check are used in these tests:
//   await expect(<something on screen>).toHaveText(...)   WAITS: re-checks until true (up to 5 seconds),
//                                                         because the page updates in the background.
//   await expect.poll(() => <function>).toEqual(...)      WAITS: re-runs the function until its result matches.
//   expect(<value already fetched>, '<message>').toBe(...) checks ONCE. Used only for data fetched from the
//                                                         API, and only AFTER a screen check that waited,
//                                                         so the server has already saved the change.

// Links between pages: real <a href> links (so open-in-new-tab and copy-link work) that carry context.

test.describe('Links between pages', { tag: '@shell' }, () => {
  test("L1 an employee name in Approvals opens that employee's profile", async ({ applyPage, approvalsPage, shell, page }) => {
    await applyPage.open();
    await shell.signInAs('E1001');
    await approvalsPage.open();

    await approvalsPage.employeeLink('L044').click();

    await expect(page).toHaveURL(/\/employees\/E1004$/);
    await expect(shell.pageTitle).toContainText('Rahul Verma');
  });

  test('L2 a leave in a profile opens the calendar on its month, highlighted, with details', async ({ profilePage, calendarPage, page }) => {
    await profilePage.open('E1003');
    await profilePage.leaveLink('L039').click();

    await expect(page).toHaveURL(/\/calendar\?month=2026-04&highlight=L039$/);
    await expect(calendarPage.monthLabel).toHaveText('April 2026');
    await expect(calendarPage.chip('L039').first()).toHaveAttribute('data-highlighted', 'true');
    await expect(calendarPage.details).toContainText('Request L039');
  });

  test('L2b a link to a cancelled request still shows and highlights it', async ({ applyPage, calendarPage }) => {
    await applyPage.open();
    await applyPage.cancelButton('L039').click();
    await expect(applyPage.request('L039')).toContainText('Cancelled');

    await applyPage.requestLink('L039').click();

    await expect(calendarPage.chip('L039').first()).toHaveAttribute('data-status', 'Cancelled');
    await expect(calendarPage.chip('L039').first()).toHaveAttribute('data-highlighted', 'true');
  });

  test('L3 every cross-page link is a real link with the expected address', async ({ applyPage, approvalsPage, profilePage, shell }) => {
    await applyPage.open();
    await expect(applyPage.requestLink('L047')).toHaveAttribute('href', linkHref('/calendar?month=2026-03&highlight=L047'));

    await shell.signInAs('E1001');
    await approvalsPage.open();
    await expect(approvalsPage.employeeLink('L044')).toHaveAttribute('href', linkHref('/employees/E1004'));

    await profilePage.open('E1003');
    await expect(profilePage.supervisor.getByRole('link')).toHaveAttribute('href', linkHref('/employees/E1001'));
    await expect(profilePage.leaveLink('L039')).toHaveAttribute('href', linkHref('/calendar?month=2026-04&highlight=L039'));
  });

  test('L4 Back from a profile returns to the same Approvals page', async ({ applyPage, approvalsPage, shell, page }) => {
    await applyPage.open();
    await shell.signInAs('E1001');
    await approvalsPage.open('?page=2');

    await approvalsPage.employeeLink('L028').click();
    await expect(page).toHaveURL(/\/employees\/E1004$/);
    await page.goBack();

    await expect(page).toHaveURL(/\/approvals\?page=2$/);
    await expect(approvalsPage.pager.summary).toHaveText('Showing 6–10 of 14');
  });
});
