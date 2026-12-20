import { test, expect } from '../support/fixtures';

// Three kinds of check are used in these tests:
//   await expect(<something on screen>).toHaveText(...)   WAITS: re-checks until true (up to 5 seconds),
//                                                         because the page updates in the background.
//   await expect.poll(() => <function>).toEqual(...)      WAITS: re-runs the function until its result matches.
//   expect(<value already fetched>, '<message>').toBe(...) checks ONCE. Used only for data fetched from the
//                                                         API, and only AFTER a screen check that waited,
//                                                         so the server has already saved the change.

// Pagination: 5 rows per page, page number in the URL (?page=2), page 1 has no page parameter.

test.describe('Pagination', { tag: '@shell' }, () => {
  test.beforeEach(async ({ applyPage, shell }) => {
    await applyPage.open();
    await shell.signInAs('E1001');   // Anita: 14 pending approvals = 3 pages
  });

  test('PG1 shows the range and total; Previous disabled on page 1, Next disabled on the last', async ({ approvalsPage }) => {
    await approvalsPage.open();
    await expect(approvalsPage.pager.summary).toHaveText('Showing 1–5 of 14');
    await expect(approvalsPage.pager.previous).toBeDisabled();
    await expect(approvalsPage.pager.pageButton(1)).toHaveAttribute('aria-current', 'page');

    await approvalsPage.pager.pageButton(3).click();

    await expect(approvalsPage.pager.summary).toHaveText('Showing 11–14 of 14');
    await expect(approvalsPage.pager.next).toBeDisabled();
    await expect(approvalsPage.pager.previous).toBeEnabled();
  });

  test('PG2 opening ?page=2 directly shows page 2; Back returns to page 1', async ({ approvalsPage, page }) => {
    await approvalsPage.open();
    await approvalsPage.pager.next.click();
    await expect(page).toHaveURL(/\/approvals\?page=2$/);
    await expect.poll(() => approvalsPage.rowIds()).toEqual(['L035', 'L029', 'L028', 'L025', 'L024']);

    await page.goBack();
    await expect(page).toHaveURL(/\/approvals$/);
    await expect(approvalsPage.pager.summary).toHaveText('Showing 1–5 of 14');

    await approvalsPage.open('?page=2');
    await expect(approvalsPage.pager.summary).toHaveText('Showing 6–10 of 14');
  });

  test('PG3 approving the only rows on the last page moves to the previous page', async ({ approvalsPage, page }) => {
    await approvalsPage.open('?page=3');
    await expect.poll(() => approvalsPage.rowIds()).toEqual(['L021', 'L020', 'L018', 'L017']);

    // Leave one row on page 3 (11 left), then approve it: page 3 no longer exists
    for (const id of ['L021', 'L020', 'L018']) {
      await approvalsPage.approveButton(id).click();
      await expect(approvalsPage.row(id)).toHaveCount(0);
    }
    await approvalsPage.approveButton('L017').click();

    await expect(page).toHaveURL(/page=2$/);
    await expect(approvalsPage.pager.summary).toHaveText('Showing 6–10 of 10');
  });

  test('PG4 changing a filter returns to page 1', async ({ employeesPage, page }) => {
    await employeesPage.open('?page=3');
    await expect(employeesPage.pager.summary).toHaveText('Showing 11–15 of 16');

    await employeesPage.teamFilter.selectOption('Payments');

    await expect(page).toHaveURL(/\/employees\?team=Payments$/);
    await expect(employeesPage.pager.summary).toHaveText('Showing 1–5 of 8');
  });

  test('PG5 the API is asked for the right page', async ({ approvalsPage, page }) => {
    await approvalsPage.open();
    // Start listening BEFORE clicking, so the request cannot be missed; then click.
    const pageTwoRequestArrives = page.waitForRequest(
      (request) => request.url().includes('/api/leaves') && request.url().includes('_page=2'));
    await approvalsPage.pager.next.click();
    const pageTwoRequest = await pageTwoRequestArrives;

    const requestUrl = new URL(pageTwoRequest.url());
    const parameters = Object.fromEntries(requestUrl.searchParams);   // e.g. { _page: '2', _limit: '5', ... }
    expect(parameters, "the API is asked for page 2 of Anita's pending requests, newest first").toMatchObject({
      supervisorId: 'E1001', status: 'Pending', _page: '2', _limit: '5', _sort: 'createdAt,id', _order: 'desc,desc',
    });
  });

  test('PG6 My requests pages too (Priya has 12 requests)', async ({ applyPage, shell }) => {
    await shell.signInAs('E1003');
    await expect(applyPage.pager.summary).toHaveText('Showing 1–5 of 12');
    await expect.poll(() => applyPage.rowIds()).toEqual(['L047', 'L046', 'L039', 'L035', 'L025']);
  });
});
