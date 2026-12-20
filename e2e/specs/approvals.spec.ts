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
});
