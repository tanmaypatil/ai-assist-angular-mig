import { test, expect } from '../support/fixtures';

// Three kinds of check are used in these tests:
//   await expect(<something on screen>).toHaveText(...)   WAITS: re-checks until true (up to 5 seconds),
//                                                         because the page updates in the background.
//   await expect.poll(() => <function>).toEqual(...)      WAITS: re-runs the function until its result matches.
//   expect(<value already fetched>, '<message>').toBe(...) checks ONCE. Used only for data fetched from the
//                                                         API, and only AFTER a screen check that waited,
//                                                         so the server has already saved the change.

// Apply for leave. Signed in as Priya Sharma (E1003, the default user), "today" = 2 March 2026.
// Her balances: Annual 16, Sick 6, Casual 6. Pending Casual days: 5 (L020: 2, L025: 3).

test.describe('Apply for leave', { tag: '@apply' }, () => {
  test.beforeEach(async ({ applyPage, shell }) => {
    await applyPage.open();
    await expect(shell.pageTitle).toHaveText('Apply for leave');
  });

  test('A1 a valid request is submitted and shown as Pending at the top of My requests', async ({ applyPage, api }) => {
    await applyPage.applyFor({ type: 'Annual', from: '2026-05-08', to: '2026-05-11', reason: 'Cousin wedding in Pune' });

    await expect(applyPage.success).toHaveText('Leave request L051 submitted.');
    await expect.poll(() => applyPage.firstRowId()).toBe('L051');
    await expect(applyPage.request('L051')).toContainText('08 May 2026 – 11 May 2026');
    await expect(applyPage.request('L051')).toContainText('Pending');

    const savedLeave = await api.leave('L051');
    expect(savedLeave, 'L051 is saved on the server with the details entered').toMatchObject({ empId: 'E1003', supervisorId: 'E1001', type: 'Annual',
      from: '2026-05-08', to: '2026-05-11', days: 2, status: 'Pending' });
  });

  test('A2 a to-date before the from-date shows an error and disables submit', async ({ applyPage }) => {
    await applyPage.fill({ from: '2026-03-10', to: '2026-03-09', reason: 'Family function at home' });

    await expect(applyPage.error('range')).toHaveText('To date must be on or after the from date.');
    await expect(applyPage.submit).toBeDisabled();
  });

  test('A2b a from-date in the past is rejected', async ({ applyPage }) => {
    await applyPage.fill({ from: '2026-02-27', to: '2026-03-03', reason: 'Family function at home' });

    await expect(applyPage.error('past')).toHaveText('From date cannot be in the past.');
    await expect(applyPage.submit).toBeDisabled();
  });

  test('A3 Friday to Monday counts 2 working days', async ({ applyPage }) => {
    await applyPage.fill({ from: '2026-05-08', to: '2026-05-11', reason: 'Long weekend trip' });

    await expect(applyPage.workingDays).toHaveText('Working days: 2');
  });

  test('A4 a request above the balance, pending days included, is blocked', async ({ applyPage }) => {
    await applyPage.type.selectOption('Casual');
    await expect(applyPage.balance).toHaveText('Balance: 6 days, 5 already pending');

    // 2 working days, but only 6 - 5 = 1 Casual day is really free
    await applyPage.fill({ type: 'Casual', from: '2026-06-01', to: '2026-06-02', reason: 'Checking the balance rule' });

    await expect(applyPage.error('balance')).toHaveText(
      'Not enough Casual balance: 2 days requested, 1 available (5 already pending).');
    await expect(applyPage.submit).toBeDisabled();
  });

  test('A5 a request overlapping an existing one is rejected', async ({ applyPage }) => {
    // L017 is Priya's pending request for 3 to 4 March
    await applyPage.fill({ from: '2026-03-04', to: '2026-03-05', reason: 'Overlapping on purpose' });

    await expect(applyPage.error('overlap')).toHaveText('You already have a leave request for these dates (L017).');
    await expect(applyPage.submit).toBeDisabled();
  });

  test('A6 a reason shorter than 10 characters is rejected', async ({ applyPage }) => {
    await applyPage.fill({ from: '2026-05-08', to: '2026-05-08', reason: 'short' });

    await expect(applyPage.error('reason')).toHaveText('Reason must be at least 10 characters.');
    await expect(applyPage.submit).toBeDisabled();
  });

  test('A7 cancelling a pending request marks it Cancelled', async ({ applyPage, api }) => {
    // L039 (Annual, 7 to 8 April) is on page 1 of My requests
    await applyPage.cancelButton('L039').click();

    await expect(applyPage.request('L039')).toContainText('Cancelled');
    await expect(applyPage.cancelButton('L039')).toHaveCount(0);
    const cancelledLeave = await api.leave('L039');
    expect(cancelledLeave.status, 'L039 is saved as Cancelled on the server').toBe('Cancelled');
  });

  test("A8 a manager's own request is approved automatically and deducted at once", async ({ applyPage, shell, api }) => {
    await shell.signInAs('E1001');   // Anita Rao: no supervisor above her
    await expect(applyPage.managerNote).toHaveText('As a manager, your requests are approved automatically.');
    await expect(shell.approvalsBadge).toHaveText('14');   // Anita's pending approvals before applying

    await applyPage.applyFor({ type: 'Annual', from: '2026-05-18', to: '2026-05-19', reason: 'Manager offsite travel' });

    await expect(applyPage.success).toHaveText('Leave request L051 approved automatically.');
    await expect(applyPage.request('L051')).toContainText('Approved');
    const anita = await api.employee('E1001');
    expect(anita.balance.annual, "Anita's Annual balance: 18 minus the 2 days taken").toBe(18 - 2);
    await expect(shell.approvalsBadge).toHaveText('14');   // unchanged: not added to anyone's approvals
  });

  test('A9 a from date or to date can not be a weekend', async ({ applyPage }) => {
    await applyPage.fill({ from: '2027-01-16', to: '2027-01-17', reason: 'Weekend trip to Lonavala' });
     //  Saturday 16 to January 2027: from date and  to date is a are weekend
    await expect(applyPage.error('weekend')).toHaveText('From date and to date must be weekdays.');
    await expect(applyPage.submit).toBeDisabled();
  });

  test('A9b a weekday from date with a weekend to date is also blocked', async ({ applyPage }) => {
    // Friday 15 to Saturday 16 January 2027: the to date is a Saturday
    await applyPage.fill({ from: '2027-01-15', to: '2027-01-16', reason: 'Long weekend at home' });

    await expect(applyPage.error('weekend')).toHaveText('From date and to date must be weekdays.');
    await expect(applyPage.submit).toBeDisabled();
  });

  test('A10 a colleague can be chosen to hand work over to', async ({ applyPage, api }) => {
    await applyPage.fill({ from: '2026-05-08', to: '2026-05-08', reason: 'Handing over to a colleague' });
    await applyPage.picker.openButton.click();
    await expect(applyPage.picker.dialog).toBeVisible();
    await applyPage.picker.nameFilter.fill('sneha');
    await applyPage.picker.cell('Sneha Iyer').click();

    await expect(applyPage.picker.dialog).toBeHidden();
    await expect(applyPage.handOverTo).toHaveValue('Sneha Iyer (E1005)');
    await applyPage.submit.click();
    await expect(applyPage.success).toHaveText('Leave request L051 submitted.');
    await expect(applyPage.handOverTo).toHaveValue('');   // the form is empty again
    const savedLeave = await api.leave('L051');
    expect(savedLeave.handOverTo, "Sneha's ID is saved with the request").toBe('E1005');
  });

  test('A10b the picker leaves out the applicant; Cancel and Clear work', async ({ applyPage }) => {
    await applyPage.picker.openButton.click();
    await applyPage.picker.nameFilter.fill('pri');
    await expect(applyPage.picker.cell('Priya Sharma')).toHaveCount(0);   // yourself
    await applyPage.picker.nameFilter.fill('rahul');
    await applyPage.picker.cell('Rahul Verma').click();
    await expect(applyPage.handOverTo).toHaveValue('Rahul Verma (E1004)');

    await applyPage.picker.openButton.click();
    await applyPage.picker.cancel.click();
    await expect(applyPage.handOverTo).toHaveValue('Rahul Verma (E1004)');   // unchanged

    await applyPage.picker.clearButton.click();
    await expect(applyPage.handOverTo).toHaveValue('');
  });

  test('A11 required fields and wrong dates are explained after leaving the field', async ({ applyPage }) => {
    await applyPage.from.focus();
    await applyPage.from.blur();
    await expect(applyPage.fromMessage).toHaveText('From date is required.');

    await applyPage.from.fill('next friday');
    await applyPage.from.blur();
    await expect(applyPage.fromMessage).toHaveText('Enter a date like 08 May 2026.');

    await applyPage.reason.focus();
    await applyPage.reason.blur();
    await expect(applyPage.error('reason')).toHaveText('Reason is required.');
    await expect(applyPage.submit).toBeDisabled();
  });

  // The only test that clicks in the calendar popup.
  test('A12 a date can be picked in the calendar; weekends cannot', { tag: '@widget' }, async ({ applyPage }) => {
    await applyPage.fromCalendarButton.click();
    await expect(applyPage.calendarDay(7)).toBeDisabled();   // Saturday 7 March

    await applyPage.calendarDay(10).click();

    await expect(applyPage.from).toHaveValue('10 Mar 2026');
  });

  test('A13 the calendar popup has Today, Clear and Done', { tag: '@widget' }, async ({ applyPage }) => {
    await applyPage.fromCalendarButton.click();
    await applyPage.popupButton('Today').click();
    await expect(applyPage.from).toHaveValue('02 Mar 2026');
    await expect(applyPage.popupButton('Today')).toHaveCount(0);   // the popup closed

    await applyPage.fromCalendarButton.click();
    await applyPage.popupButton('Done').click();
    await expect(applyPage.popupButton('Done')).toHaveCount(0);
    await expect(applyPage.from).toHaveValue('02 Mar 2026');       // Done changes nothing

    await applyPage.fromCalendarButton.click();
    await applyPage.popupButton('Clear').click();
    await expect(applyPage.from).toHaveValue('');
    await expect(applyPage.popupButton('Clear')).toHaveCount(0);
  });

  test('A14 the Down arrow key in a date box opens the calendar, and Escape closes it', { tag: '@widget' }, async ({ applyPage, page }) => {
    await applyPage.from.press('ArrowDown');
    await expect(applyPage.popupButton('Done')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(applyPage.popupButton('Done')).toHaveCount(0);
  });
});
