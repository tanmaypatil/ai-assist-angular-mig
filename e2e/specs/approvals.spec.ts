import { readFileSync } from 'node:fs';
import type { Locator, Page } from '@playwright/test';
import { test, expect } from '../support/fixtures';

// Three kinds of check are used in these tests:
//   await expect(<something on screen>).toHaveText(...)   WAITS: re-checks until true (up to 5 seconds),
//                                                         because the page updates in the background.
//   await expect.poll(() => <function>).toEqual(...)      WAITS: re-runs the function until its result matches.
//   expect(<value already fetched>, '<message>').toBe(...) checks ONCE. Used only for data fetched from the
//                                                         API, and only AFTER a screen check that waited,
//                                                         so the server has already saved the change.

// Approvals. Anita Rao (E1001) supervises the Platform team: 14 pending requests,
// newest submitted first: L048, L045, L044, L041, L039 | L035, L029, L028, L025, L024 | L021, L020, L018, L017.
// Rahul Verma (E1004): Annual 15, Sick 8, Casual 5; L044 is his pending Casual request for 3 days.

test.describe('Approvals', { tag: '@approvals' }, () => {
  test.beforeEach(async ({ applyPage, shell }) => {
    await applyPage.open();
    await shell.signInAs('E1001');
  });

  test("P1 a supervisor sees only their direct reports' pending requests, newest first", async ({ approvalsPage }) => {
    await approvalsPage.open();

    await expect(approvalsPage.count).toHaveText('14 pending requests');
    await expect.poll(() => approvalsPage.rowIds()).toEqual(['L048', 'L045', 'L044', 'L041', 'L039']);
    // Vikram's team (Payments) never appears here
    await expect(approvalsPage.row('L050')).toHaveCount(0);
  });

  test('P2 approving sets Approved and deducts the balance', async ({ approvalsPage, api }) => {
    await approvalsPage.open();
    await approvalsPage.approveButton('L044').click();

    await expect(approvalsPage.row('L044')).toHaveCount(0);
    await expect(approvalsPage.count).toHaveText('13 pending requests');
    const approvedLeave = await api.leave('L044');
    expect(approvedLeave.status, 'L044 is saved as Approved on the server').toBe('Approved');
    const rahul = await api.employee('E1004');
    expect(rahul.balance.casual, "Rahul's Casual balance: 5 minus the 3 days approved").toBe(5 - 3);
  });

  test('P2b approval is blocked, and nothing changes, when the balance is short', async ({ approvalsPage, api }) => {
    await api.patch('/employees/E1004', { balance: { annual: 15, sick: 8, casual: 2 } });
    await approvalsPage.open();
    await approvalsPage.approveButton('L044').click();

    await expect(approvalsPage.approveError('L044')).toHaveText('Cannot approve: 3 days requested, only 2 Casual days left.');
    await expect(approvalsPage.row('L044')).toBeVisible();
    const unchangedLeave = await api.leave('L044');
    expect(unchangedLeave.status, 'L044 is still Pending on the server').toBe('Pending');
    const rahul = await api.employee('E1004');
    expect(rahul.balance.casual, "Rahul's Casual balance is unchanged").toBe(2);
  });

  test('P3 rejecting needs a comment', async ({ approvalsPage, api }) => {
    await approvalsPage.open();
    await approvalsPage.rejectButton('L048').click();
    await approvalsPage.rejectConfirm.click();

    await expect(approvalsPage.rejectError).toHaveText('A comment is required to reject a request.');
    const stillPending = await api.leave('L048');
    expect(stillPending.status, 'L048 is still Pending: a reject without a comment saves nothing').toBe('Pending');

    await approvalsPage.rejectComment.fill('Release week, please move it');
    await approvalsPage.rejectConfirm.click();

    await expect(approvalsPage.row('L048')).toHaveCount(0);
    const rejectedLeave = await api.leave('L048');
    expect(rejectedLeave, 'L048 is saved as Rejected, with the comment').toMatchObject({ status: 'Rejected', comment: 'Release week, please move it' });
  });

  test('P4 an employee opening /approvals is sent to /apply', async ({ page, shell, approvalsPage }) => {
    await shell.signInAs('E1003');
    await approvalsPage.open();

    await expect(page).toHaveURL(/\/apply$/);
    await expect(shell.navLink('approvals')).toHaveCount(0);
  });

  test('P5 the menu badge drops after an approval', async ({ approvalsPage, shell }) => {
    await approvalsPage.open();
    await expect(shell.approvalsBadge).toHaveText('14');

    await approvalsPage.approveButton('L048').click();

    await expect(shell.approvalsBadge).toHaveText('13');
  });

  test("P6 a new request from a report appears first in the supervisor's approvals", async ({ applyPage, approvalsPage, shell }) => {
    await shell.signInAs('E1003');
    await applyPage.applyFor({ type: 'Sick', from: '2026-12-21', to: '2026-12-22', reason: 'Year end family trip' });
    await expect(applyPage.success).toHaveText('Leave request L051 submitted.');

    await shell.signInAs('E1001');
    await approvalsPage.open();

    await expect.poll(() => approvalsPage.firstRowId()).toBe('L051');
    await expect(approvalsPage.count).toHaveText('15 pending requests');
  });

  test('P3b Cancel closes the reject dialog and changes nothing', async ({ approvalsPage, api }) => {
    await approvalsPage.open();
    await approvalsPage.rejectButton('L048').click();
    await expect(approvalsPage.rejectDialog).toBeVisible();
    await approvalsPage.rejectCancel.click();

    await expect(approvalsPage.rejectDialog).toBeHidden();
    await expect(approvalsPage.row('L048')).toBeVisible();
    const leave = await api.leave('L048');
    expect(leave.status, 'L048 is still Pending on the server').toBe('Pending');
  });

  test('P3c leaving the page with the dialog open does not leave the next page blocked', async ({ approvalsPage, shell, page }) => {
    await shell.navLink('employees').click();
    await shell.navLink('approvals').click();
    await approvalsPage.rejectButton('L048').click();
    await expect(approvalsPage.rejectDialog).toBeVisible();

    await page.goBack();

    await expect(shell.pageTitle).toHaveText('Employees');
    await shell.navLink('calendar').click();   // fails if the dialog's grey backdrop is still there
    await expect(shell.pageTitle).toHaveText('Leave calendar');
  });

  test('P7 clicking a column title sorts all requests on the server, not just this page', async ({ approvalsPage }) => {
    await approvalsPage.open();
    await approvalsPage.sortBy('Dates');
    // The earliest leaves come from all three pages of the default order
    await expect.poll(() => approvalsPage.rowIds()).toEqual(['L017', 'L035', 'L045', 'L018', 'L041']);
    await expect(approvalsPage.columnHeader('Dates')).toHaveAttribute('aria-sort', 'ascending');

    await approvalsPage.sortBy('Dates');
    await expect.poll(() => approvalsPage.firstRowId()).toBe('L024');
    await expect(approvalsPage.columnHeader('Dates')).toHaveAttribute('aria-sort', 'descending');
  });

  test('P8 column filters combine, and say so when nothing matches', async ({ approvalsPage }) => {
    await approvalsPage.open();
    await approvalsPage.employeeFilter.fill('rahul');
    await expect.poll(() => approvalsPage.rowIds()).toEqual(['L044', 'L028']);
    await expect(approvalsPage.count).toHaveText('2 pending requests');

    await approvalsPage.typeFilter.selectOption({ label: 'Casual' });
    await expect.poll(() => approvalsPage.rowIds()).toEqual(['L044']);

    await approvalsPage.employeeFilter.fill('nobody');
    await expect(approvalsPage.noMatch).toHaveText('No pending requests match the filters.');

    await approvalsPage.employeeFilter.fill('');
    await expect(approvalsPage.count).toHaveText('6 pending requests');   // still filtered by Casual
  });

  test('P9 several requests can be approved together', async ({ approvalsPage, api, shell }) => {
    await approvalsPage.open();
    await expect(approvalsPage.approveSelected).toBeDisabled();
    await approvalsPage.checkbox('L048').click();
    await approvalsPage.checkbox('L045').click();
    await expect(approvalsPage.approveSelected).toHaveText('Approve selected (2)');

    await approvalsPage.approveSelected.click();

    await expect(approvalsPage.message).toHaveText('2 of 2 selected requests approved.');
    await expect(approvalsPage.count).toHaveText('12 pending requests');
    await expect(shell.approvalsBadge).toHaveText('12');
    await expect(approvalsPage.approveSelected).toHaveText('Approve selected (0)');
    const arjunsLeave = await api.leave('L048');
    const meerasLeave = await api.leave('L045');
    expect([arjunsLeave.status, meerasLeave.status], 'both are Approved on the server').toEqual(['Approved', 'Approved']);
  });

  test('P9c the box in the heading selects every request on the page, and none again', async ({ approvalsPage }) => {
    await approvalsPage.open();

    await approvalsPage.selectAll.click();
    await expect(approvalsPage.approveSelected).toHaveText('Approve selected (5)');
    await expect(approvalsPage.checkbox('L048')).toBeChecked();

    await approvalsPage.selectAll.click();
    await expect(approvalsPage.approveSelected).toHaveText('Approve selected (0)');
    await expect(approvalsPage.checkbox('L048')).not.toBeChecked();

    // Another page starts with nothing selected.
    await approvalsPage.selectAll.click();
    await approvalsPage.pager.next.click();
    await expect(approvalsPage.pager.summary).toHaveText('Showing 6–10 of 14');
    await expect(approvalsPage.approveSelected).toHaveText('Approve selected (0)');
    await expect(approvalsPage.selectAll).not.toBeChecked();
  });

  test('P9b approving together checks each balance after the previous approval', async ({ approvalsPage, api }) => {
    // Arjun (E1006) has two requests on page 1: L048 (2 Annual days) and L041 (2 Casual days).
    // Make them compete for the same balance: both Annual, with only 3 days left.
    await api.patch('/leaves/L041', { type: 'Annual' });
    await api.patch('/employees/E1006', { balance: { annual: 3, sick: 6, casual: 6 } });
    await approvalsPage.open();
    await approvalsPage.checkbox('L048').click();
    await approvalsPage.checkbox('L041').click();

    await approvalsPage.approveSelected.click();

    await expect(approvalsPage.message).toHaveText('1 of 2 selected requests approved.');
    await expect(approvalsPage.approveError('L041')).toHaveText('Cannot approve: 2 days requested, only 1 Annual day left.');
    const arjun = await api.employee('E1006');
    expect(arjun.balance.annual, "Arjun's Annual balance: 3 minus the 2 days of L048 only").toBe(3 - 2);
  });

  test('P9e Shift + click selects every row in between', async ({ approvalsPage }) => {
    await approvalsPage.open();

    await approvalsPage.checkbox('L045').click();
    await approvalsPage.checkbox('L041').click({ modifiers: ['Shift'] });
    await expect(approvalsPage.approveSelected).toHaveText('Approve selected (3)');
    await expect(approvalsPage.checkbox('L044')).toBeChecked();
    await expect(approvalsPage.checkbox('L048')).not.toBeChecked();

    // It works upwards too, and never takes a row out of the selection.
    await approvalsPage.checkbox('L048').click({ modifiers: ['Shift'] });
    await expect(approvalsPage.approveSelected).toHaveText('Approve selected (4)');
  });

  test('P9d an approval finishes even when the user leaves the screen halfway', async ({ approvalsPage, shell, api, page }) => {
    await approvalsPage.open();
    // Approving is two requests: the status, then the balance. Hold the first one back.
    let releaseStatusRequest = () => {};
    const released = new Promise<void>((resolve) => { releaseStatusRequest = resolve; });
    await page.route('**/api/leaves/L048', async (route) => {
      await released;
      await route.continue();
    });
    const balanceBefore = (await api.employee('E1006')).balance.annual;

    await approvalsPage.approveButton('L048').click();
    await shell.navLink('employees').click();
    await expect(shell.pageTitle).toHaveText('Employees');
    releaseStatusRequest();

    // L048 is 2 Annual days.
    await expect.poll(async () => (await api.employee('E1006')).balance.annual).toBe(balanceBefore - 2);
    expect((await api.leave('L048')).status).toBe('Approved');
  });

  test('P10 requests waiting more than 5 days are marked', async ({ approvalsPage }) => {
    await approvalsPage.open();
    await expect(approvalsPage.row('L044')).toContainText('5 days');
    await expect(approvalsPage.row('L044')).toHaveAttribute('data-overdue', 'false');
    await expect(approvalsPage.row('L041')).toContainText('6 days');
    await expect(approvalsPage.row('L041')).toHaveAttribute('data-overdue', 'true');
  });

  test('P11 the CSV file holds every matching request, not only this page', async ({ approvalsPage, page }) => {
    await approvalsPage.open();
    await approvalsPage.typeFilter.selectOption({ label: 'Casual' });
    await expect(approvalsPage.pager.summary).toHaveText('Showing 1–5 of 6');

    const downloadStarts = page.waitForEvent('download');
    await approvalsPage.exportCsv.click();
    const download = await downloadStarts;

    expect(download.suggestedFilename()).toBe('pending-approvals.csv');
    const text = readFileSync(await download.path(), 'utf8');
    const lines = text.trim().split(/\r?\n/);
    expect(lines[0], 'the first line holds the column titles').toBe('"ID","Employee","Type","Dates","Days","Waiting","Reason"');
    expect(lines.length, 'one title line and 6 requests').toBe(1 + 6);
    expect(lines[1]).toBe('"L044","Rahul Verma","Casual","20 Apr 2026 - 22 Apr 2026",3,5,"House shifting"');
    // Afterwards the screen shows one page again
    await expect(approvalsPage.rows).toHaveCount(5);
  });

  test('P11b the columns in the CSV file have the order the user gave them', async ({ approvalsPage, page }) => {
    await approvalsPage.open();
    await expect(approvalsPage.rows).toHaveCount(5);
    await dragColumn(page, approvalsPage.columnHeader('Type'), approvalsPage.columnHeader('Waiting'));

    const downloadStarts = page.waitForEvent('download');
    await approvalsPage.exportCsv.click();
    const download = await downloadStarts;

    const text = readFileSync(await download.path(), 'utf8');
    const titles = text.split(/\r?\n/)[0];
    expect(titles).toBe('"ID","Employee","Dates","Days","Waiting","Type","Reason"');
  });

  test('P3b the x in a heading filter clears it', async ({ approvalsPage }) => {
    await approvalsPage.open();
    await expect(approvalsPage.clearFilter).toHaveCount(0);

    await approvalsPage.employeeFilter.fill('Rahul');
    await expect(approvalsPage.count).not.toHaveText('14 pending requests');
    await approvalsPage.clearFilter.click();

    await expect(approvalsPage.employeeFilter).toHaveValue('');
    await expect(approvalsPage.count).toHaveText('14 pending requests');
  });

  test('P12b columns saved by the legacy app are kept', async ({ approvalsPage, page }) => {
    // What the legacy app stores in the browser: Dates sorted oldest first, Type first and wider.
    const savedByLegacyApp = {
      columns: [
        { name: 'type', visible: true, width: 170, sort: {} },
        { name: 'id', visible: true, width: 80, sort: {} },
        { name: 'empName', visible: true, width: '*', sort: {} },
        { name: 'from', visible: true, width: 200, sort: { direction: 'asc', priority: 0 } },
        { name: 'days', visible: true, width: 70, sort: {} },
        { name: 'createdAt', visible: true, width: 95, sort: {} },
        { name: 'reason', visible: true, width: '*', sort: {} },
        { name: 'actions', visible: true, width: 135, sort: {} },
      ],
      scrollFocus: {}, selection: [], grouping: {}, treeView: {}, pagination: {},
    };
    await page.evaluate((saved) => localStorage.setItem('leave.approvalsGrid', JSON.stringify(saved)), savedByLegacyApp);

    await approvalsPage.open();

    await expect.poll(() => approvalsPage.firstRowId()).toBe('L017');
    await expect.poll(() => widthOf(approvalsPage.columnHeader('Type'))).toBeGreaterThan(160);   // 100 by default
    const typeBox = await approvalsPage.columnHeader('Type').boundingBox();
    const idBox = await approvalsPage.columnHeader('ID').boundingBox();
    expect(typeBox!.x, 'Type stands before ID').toBeLessThan(idBox!.x);
  });

  test('P12 sorting and column width survive a reload, until Reset columns', async ({ approvalsPage, page }) => {
    await approvalsPage.open();
    await expect(approvalsPage.rows).toHaveCount(5);
    const originalWidth = await widthOf(approvalsPage.columnHeader('Type'));

    await approvalsPage.sortBy('Dates');
    await expect.poll(() => approvalsPage.firstRowId()).toBe('L017');
    await dragRightEdge(page, approvalsPage.columnHeader('Type'), 60);
    await expect.poll(() => widthOf(approvalsPage.columnHeader('Type'))).toBeGreaterThan(originalWidth + 40);

    await page.reload();
    await expect.poll(() => approvalsPage.firstRowId()).toBe('L017');
    await expect.poll(() => widthOf(approvalsPage.columnHeader('Type'))).toBeGreaterThan(originalWidth + 40);

    await approvalsPage.resetColumns.click();
    await expect.poll(() => approvalsPage.firstRowId()).toBe('L048');   // newest first again
    await expect.poll(() => widthOf(approvalsPage.columnHeader('Type'))).toBe(originalWidth);
  });

  test('P13 hovering a reason shows it in full', async ({ approvalsPage }) => {
    await approvalsPage.open();
    await approvalsPage.reason('L048').hover();
    await expect(approvalsPage.tooltip).toHaveText('Family function in hometown');
  });
});

/** The width of an element on screen, in whole pixels. */
async function widthOf(element: Locator): Promise<number> {
  const box = await element.boundingBox();
  return box === null ? 0 : Math.round(box.width);
}

/** Drags a column by its title and drops it just after another column. */
async function dragColumn(page: Page, columnTitle: Locator, dropAfter: Locator) {
  const from = await columnTitle.boundingBox();
  const to = await dropAfter.boundingBox();
  if (from === null || to === null) {
    throw new Error('The column titles are not on screen');
  }
  const titleY = from.y + 12;
  await page.mouse.move(from.x + 20, titleY);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width - 15, titleY, { steps: 15 });
  await page.mouse.up();
}

/** Drags the right edge of a column title sideways, as a user does to make the column wider. */
async function dragRightEdge(page: Page, columnTitle: Locator, pixels: number) {
  const box = await columnTitle.boundingBox();
  if (box === null) {
    throw new Error('The column title is not on screen');
  }
  const edgeX = box.x + box.width - 2;
  const middleY = box.y + 12;
  await page.mouse.move(edgeX, middleY);
  await page.mouse.down();
  await page.mouse.move(edgeX + pixels, middleY, { steps: 5 });
  await page.mouse.up();
}
