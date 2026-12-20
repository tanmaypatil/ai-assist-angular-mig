import { test, expect } from '../support/fixtures';

// Three kinds of check are used in these tests:
//   await expect(<something on screen>).toHaveText(...)   WAITS: re-checks until true (up to 5 seconds),
//                                                         because the page updates in the background.
//   await expect.poll(() => <function>).toEqual(...)      WAITS: re-runs the function until its result matches.
//   expect(<value already fetched>, '<message>').toBe(...) checks ONCE. Used only for data fetched from the
//                                                         API, and only AFTER a screen check that waited,
//                                                         so the server has already saved the change.

test.describe('Left menu', { tag: '@shell' }, () => {
  test('N1 menu items depend on the role', async ({ applyPage, shell }) => {
    await applyPage.open();
    await expect(shell.navLink('apply')).toBeVisible();
    await expect(shell.navLink('employees')).toBeVisible();
    await expect(shell.navLink('calendar')).toBeVisible();
    await expect(shell.navLink('approvals')).toHaveCount(0);

    await shell.signInAs('E1001');

    await expect(shell.navLink('approvals')).toBeVisible();
    await expect(shell.approvalsBadge).toHaveText('14');
  });

  test('N2 the current page is marked, including on child pages and deep links', async ({ applyPage, profilePage, shell }) => {
    await applyPage.open();
    await expect(shell.navLink('apply')).toHaveAttribute('aria-current', 'page');
    await expect(shell.navLink('employees')).not.toHaveAttribute('aria-current', 'page');

    await profilePage.open('E1003');

    await expect(shell.navLink('employees')).toHaveAttribute('aria-current', 'page');
    await expect(shell.navLink('apply')).not.toHaveAttribute('aria-current', 'page');
  });

  test('N3 the collapsed menu stays collapsed after a reload', async ({ applyPage, shell, page }) => {
    await applyPage.open();
    await expect(shell.sideNav).toHaveAttribute('data-collapsed', 'false');

    await shell.navToggle.click();
    await expect(shell.sideNav).toHaveAttribute('data-collapsed', 'true');
    await expect(shell.navToggle).toHaveAttribute('aria-expanded', 'false');

    await page.reload();
    await expect(shell.sideNav).toHaveAttribute('data-collapsed', 'true');
  });

  test('N4 the menu works with the keyboard', async ({ applyPage, shell, page }) => {
    await applyPage.open();
    await shell.navLink('employees').focus();
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(/\/employees$/);
    await expect(shell.pageTitle).toHaveText('Employees');
  });
});

test.describe('Breadcrumbs', { tag: '@shell' }, () => {
  test('B1 each page shows the right trail; the last crumb is not a link', async ({ applyPage, calendarPage, employeesPage, shell }) => {
    for (const [open, trail] of [
      [() => applyPage.open(), 'Home/Apply for leave'],
      [() => calendarPage.open(), 'Home/Leave calendar'],
      [() => employeesPage.open(), 'Home/Employees'],
    ] as const) {
      await open();
      await expect(shell.breadcrumbs.getByRole('listitem')).toHaveText(trail.split('/'));
      await expect(shell.currentCrumb).toHaveAttribute('aria-current', 'page');
      await expect(shell.breadcrumbs.getByRole('link')).toHaveCount(1);   // only "Home"
    }
  });

  test("B2 a profile's trail shows the employee's name, not just the ID", async ({ profilePage, shell }) => {
    await profilePage.open('E1004');

    await expect(shell.breadcrumbs.getByRole('listitem')).toHaveText(['Home', 'Employees', 'Rahul Verma (E1004)']);
  });

  test('B3 clicking a crumb goes up; the trail is right after Back', async ({ profilePage, shell, page }) => {
    await profilePage.open('E1004');
    await shell.crumb(1).click();

    await expect(page).toHaveURL(/\/employees$/);
    await expect(shell.breadcrumbs.getByRole('listitem')).toHaveText(['Home', 'Employees']);

    await page.goBack();
    await expect(shell.breadcrumbs.getByRole('listitem')).toHaveText(['Home', 'Employees', 'Rahul Verma (E1004)']);
  });
});
