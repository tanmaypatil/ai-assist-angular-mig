import { test, expect } from '../support/fixtures';

// Three kinds of check are used in these tests:
//   await expect(<something on screen>).toHaveText(...)   WAITS: re-checks until true (up to 5 seconds),
//                                                         because the page updates in the background.
//   await expect.poll(() => <function>).toEqual(...)      WAITS: re-runs the function until its result matches.
//   expect(<value already fetched>, '<message>').toBe(...) checks ONCE. Used only for data fetched from the
//                                                         API, and only AFTER a screen check that waited,
//                                                         so the server has already saved the change.

// Admin screens, for supervisors only. Signed in as Anita Rao (E1001).
// Leave types: Annual 18 days, Sick 8, Casual 6. Organisation: 3 departments, 6 teams, 48 people.

test.describe('Admin: leave types', { tag: '@admin' }, () => {
  test.beforeEach(async ({ applyPage, shell, leaveTypesPage }) => {
    await applyPage.open();
    await shell.signInAs('E1001');
    await leaveTypesPage.open();
    await expect(leaveTypesPage.cell('annual', 'daysPerYear')).toHaveText('18');
  });

  test('T1 edited rows are marked, then saved together, one request per row', async ({ leaveTypesPage, api, page }) => {
    const rowsSaved: string[] = [];
    page.on('request', (request) => {
      if (request.method() === 'PATCH') { rowsSaved.push(new URL(request.url()).pathname); }
    });
    await expect(leaveTypesPage.save).toBeDisabled();

    await leaveTypesPage.edit('annual', 'daysPerYear', '20');
    await expect(leaveTypesPage.row('annual')).toHaveAttribute('data-unsaved', 'true');
    await leaveTypesPage.edit('casual', 'description', 'Short personal errands');
    await expect(leaveTypesPage.save).toHaveText('Save changes (2)');
    expect(rowsSaved, 'nothing is sent before Save changes').toEqual([]);

    await leaveTypesPage.save.click();

    await expect(leaveTypesPage.message).toHaveText('2 leave types saved.');
    await expect(leaveTypesPage.row('annual')).toHaveAttribute('data-unsaved', 'false');
    expect(rowsSaved.sort()).toEqual(['/api/leaveTypes/annual', '/api/leaveTypes/casual']);
    const annual = await api.get('/leaveTypes/annual');
    expect(annual.daysPerYear, 'the new number is saved on the server').toBe(20);
  });

  test('T2 a number outside 0 to 60 is not saved and stays marked', async ({ leaveTypesPage, api }) => {
    await leaveTypesPage.edit('sick', 'daysPerYear', '99');
    await leaveTypesPage.save.click();

    await expect(leaveTypesPage.error('sick')).toHaveText('Sick: Days must be a number from 0 to 60.');
    await expect(leaveTypesPage.row('sick')).toHaveAttribute('data-unsaved', 'true');
    const sick = await api.get('/leaveTypes/sick');
    expect(sick.daysPerYear, 'unchanged on the server').toBe(8);

    await leaveTypesPage.edit('sick', 'daysPerYear', '10');
    await leaveTypesPage.save.click();
    await expect(leaveTypesPage.message).toHaveText('1 leave type saved.');
    await expect(leaveTypesPage.error('sick')).toHaveCount(0);
  });

  test('T3 a failed save keeps the edit, so the user can try again', async ({ leaveTypesPage, shell, page }) => {
    await page.route('**/api/leaveTypes/annual', (route) => route.fulfill({ status: 500, body: 'boom' }));
    await leaveTypesPage.edit('annual', 'daysPerYear', '20');
    await leaveTypesPage.save.click();
    await expect(shell.errorBanner).toContainText('The server had a problem (error 500). Please try again.');
    await expect(leaveTypesPage.cell('annual', 'daysPerYear')).toHaveText('20');
    await expect(leaveTypesPage.row('annual')).toHaveAttribute('data-unsaved', 'true');

    await page.unroute('**/api/leaveTypes/annual');
    await leaveTypesPage.save.click();
    await expect(leaveTypesPage.message).toHaveText('1 leave type saved.');
  });

  test('T4 Discard changes brings the saved values back', async ({ leaveTypesPage }) => {
    await leaveTypesPage.edit('annual', 'daysPerYear', '20');
    await leaveTypesPage.discard.click();

    await expect(leaveTypesPage.cell('annual', 'daysPerYear')).toHaveText('18');
    await expect(leaveTypesPage.save).toBeDisabled();
  });
});

test.describe('Admin: organisation', { tag: '@admin' }, () => {
  test.beforeEach(async ({ applyPage, shell, organisationPage }) => {
    await applyPage.open();
    await shell.signInAs('E1001');
    await organisationPage.open();
  });

  test('O1 departments open into teams, and teams into people', async ({ organisationPage }) => {
    await expect.poll(() => organisationPage.rowIds()).toEqual(['Banking', 'Control', 'Technology']);
    await expect(organisationPage.row('Banking')).toContainText('3 teams, 24 people');

    await organisationPage.toggle('Banking').click();
    await expect.poll(() => organisationPage.rowIds()).toEqual(['Banking', 'Cards', 'Lending', 'Payments', 'Control', 'Technology']);

    await organisationPage.toggle('Payments').click();
    await expect(organisationPage.row('E1002')).toContainText('Vikram Mehta');
    await expect(organisationPage.row('E1002')).toContainText('Supervisor');

    await organisationPage.toggle('Banking').click();
    await expect.poll(() => organisationPage.rowIds()).toEqual(['Banking', 'Control', 'Technology']);
  });

  test('O2 Expand all and Collapse all', async ({ organisationPage }) => {
    await organisationPage.expandAll.click();
    await expect(organisationPage.toggle('Cards')).toHaveAttribute('aria-expanded', 'true');
    await expect(organisationPage.row('E1017')).toContainText('Lakshmi Menon');

    await organisationPage.collapseAll.click();
    await expect.poll(() => organisationPage.rowIds()).toEqual(['Banking', 'Control', 'Technology']);
  });

  test('O4 the button in the heading opens and closes the whole tree', async ({ organisationPage }) => {
    await organisationPage.headingToggle.click();
    await expect(organisationPage.row('E1017')).toContainText('Lakshmi Menon');
    await expect(organisationPage.headingToggle).toHaveAttribute('aria-expanded', 'true');

    await organisationPage.headingToggle.click();
    await expect.poll(() => organisationPage.rowIds()).toEqual(['Banking', 'Control', 'Technology']);

    // It follows the other buttons.
    await organisationPage.expandAll.click();
    await expect(organisationPage.headingToggle).toHaveAttribute('aria-expanded', 'true');
  });

  test("O3 a person's name opens their profile", async ({ organisationPage, page }) => {
    await organisationPage.toggle('Control').click();
    await organisationPage.toggle('Risk').click();
    await organisationPage.personLink('E1034').click();

    await expect(page).toHaveURL(/\/employees\/E1034$/);
  });
});

test.describe('Admin: who may open it', { tag: '@admin' }, () => {
  test('W1 employees have no admin menu and are sent to /apply', async ({ applyPage, leaveTypesPage, organisationPage, shell, page }) => {
    await applyPage.open();   // Priya, an employee
    await expect(shell.navLink('leave-types')).toHaveCount(0);
    await expect(shell.navLink('organisation')).toHaveCount(0);

    await leaveTypesPage.open();
    await expect(page).toHaveURL(/\/apply$/);
    await organisationPage.open();
    await expect(page).toHaveURL(/\/apply$/);
  });

  test('W2 switching to an employee while on an admin page leaves it', async ({ applyPage, organisationPage, shell, page }) => {
    await applyPage.open();
    await shell.signInAs('E1001');
    await organisationPage.open();
    await expect(shell.pageTitle).toHaveText('Organisation');

    await shell.signInAs('E1003');

    await expect(page).toHaveURL(/\/apply$/);
  });
});
