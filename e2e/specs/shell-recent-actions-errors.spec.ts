import { test, expect } from '../support/fixtures';
import { appUrl } from '../support/urls';

// Three kinds of check are used in these tests:
//   await expect(<something on screen>).toHaveText(...)   WAITS: re-checks until true (up to 5 seconds),
//                                                         because the page updates in the background.
//   await expect.poll(() => <function>).toEqual(...)      WAITS: re-runs the function until its result matches.
//   expect(<value already fetched>, '<message>').toBe(...) checks ONCE. Used only for data fetched from the
//                                                         API, and only AFTER a screen check that waited,
//                                                         so the server has already saved the change.

test.describe('Recent actions', { tag: '@shell' }, () => {
  test('R1 actions are listed newest first', async ({ applyPage, profilePage, shell }) => {
    await applyPage.open();
    await expect(shell.recentActionsEmpty).toBeVisible();

    await applyPage.applyFor({ type: 'Annual', from: '2026-05-08', to: '2026-05-11', reason: 'Cousin wedding in Pune' });
    await expect(applyPage.success).toBeVisible();
    await profilePage.open('E1004');

    await expect(shell.recentActionItems).toHaveText([
      'Viewed Rahul Verma (E1004)',
      'Applied for Annual leave (L051)',
    ]);
  });

  test('R2 never more than 5; a sixth action drops the oldest', async ({ profilePage, shell }) => {
    for (const id of ['E1004', 'E1005', 'E1006', 'E1007', 'E1008', 'E1009']) {
      await profilePage.open(id);
      await expect(shell.recentActionItems.first()).toContainText(`(${id})`);
    }

    await expect(shell.recentActionItems).toHaveCount(5);
    await expect(shell.recentActionItems.first()).toHaveText('Viewed Meera Pillai (E1009)');
    await expect(shell.recentActions).not.toContainText('E1004');
  });

  test('R3 clicking an entry reopens its target', async ({ applyPage, profilePage, shell, page }) => {
    await profilePage.open('E1004');
    await expect(shell.recentActionItems.first()).toHaveText('Viewed Rahul Verma (E1004)');
    await applyPage.open();

    await shell.recentActionItems.first().getByRole('link').click();

    await expect(page).toHaveURL(/\/employees\/E1004$/);
  });

  test('R4 each user sees only their own actions', async ({ profilePage, shell }) => {
    await profilePage.open('E1004');
    await expect(shell.recentActionItems).toHaveCount(1);

    await shell.signInAs('E1001');
    await expect(shell.recentActionsEmpty).toBeVisible();

    await shell.signInAs('E1003');
    await expect(shell.recentActionItems).toHaveText(['Viewed Rahul Verma (E1004)']);
  });

  test('R5 the panel and the signed-in user survive a reload', async ({ profilePage, shell, page }) => {
    await profilePage.open('E1001');
    // Wait until the first visit is recorded before switching user. With hash URLs, opening
    // the next screen does not reload the page, so a request still in flight would finish
    // after the switch and be recorded for the wrong user.
    await expect(shell.recentActionItems).toHaveText(['Viewed Anita Rao (E1001)']);
    await shell.signInAs('E1005');
    await profilePage.open('E1004');
    await expect(shell.recentActionItems).toHaveText(['Viewed Rahul Verma (E1004)']);

    await page.reload();

    await expect(shell.userSwitcher).toHaveValue('E1005');
    await expect(shell.recentActionItems).toHaveText(['Viewed Rahul Verma (E1004)']);
  });
});

test.describe('Error banner', { tag: '@shell' }, () => {
  test('E1 a server error shows the banner; closing it hides it', async ({ applyPage, shell, page }) => {
    await applyPage.open();
    await expect(applyPage.pager.next).toBeVisible();   // My requests has loaded before the server "fails"
    await page.route('**/api/leaves**', (route) => route.fulfill({ status: 500, body: 'boom' }));

    await applyPage.pager.next.click();

    await expect(shell.errorBanner).toContainText('The server had a problem (error 500). Please try again.');
    await page.getByTestId('error-banner-close').click();
    await expect(shell.errorBanner).toHaveCount(0);
  });

  test('E2 a network failure shows the banner; it clears on the next page', async ({ applyPage, shell, page }) => {
    await applyPage.open();
    await page.route('**/api/leaves**', (route) => route.abort());

    await shell.navLink('calendar').click();
    await expect(shell.errorBanner).toContainText('Could not reach the server. Check your connection and try again.');

    await page.unroute('**/api/leaves**');
    await shell.navLink('employees').click();
    await expect(shell.errorBanner).toHaveCount(0);
  });
});

test.describe('Whole app', { tag: '@shell' }, () => {
  test('X1 / and unknown addresses go to Apply for leave', async ({ page, shell }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/apply$/);
    await page.goto(appUrl('/no-such-page'));
    await expect(page).toHaveURL(/\/apply$/);
    await expect(shell.pageTitle).toHaveText('Apply for leave');
  });

  test('X2 Back, Forward and refresh keep the page and its state', async ({ calendarPage, page }) => {
    await calendarPage.open();
    await calendarPage.next.click();
    await expect(calendarPage.monthLabel).toHaveText('April 2026');

    await page.goBack();
    await expect(calendarPage.monthLabel).toHaveText('March 2026');
    await page.goForward();
    await expect(calendarPage.monthLabel).toHaveText('April 2026');
    await page.reload();
    await expect(calendarPage.monthLabel).toHaveText('April 2026');
  });
});
