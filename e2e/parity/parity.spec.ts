/*
 * PARITY TESTS: the same steps on two apps, compared side by side.
 *
 * The functional tests (e2e/specs) check that ONE app behaves correctly. These check that TWO
 * apps behave the SAME, in two ways:
 *   1. The part of the screen that matters has the same structure (headings, tables, buttons,
 *      text), using Playwright's ARIA snapshot: a text outline of the page, as a screen reader sees it.
 *      Grids are the exception: two grid libraries never build the same outline, so for a grid the
 *      text of its rows is compared instead.
 *   2. The two apps send the same requests to their APIs: same URLs, same parameters, same data.
 *
 * Until Phase 4 both apps are the legacy app (on :8080 and :8081, each with its own API).
 * They must pass that way first, or the migration would chase differences that are not real.
 * In Phase 4 the second app becomes the Angular 22 app (set PARITY_OTHER_URL and PARITY_OTHER_API_URL).
 */
import { test as base, expect, type APIRequestContext, type Browser, type Locator, type Page, type Request } from '@playwright/test';
import { elementsWithTestIdStartingWith } from '../pages/test-ids';
import { TODAY, type AppOptions } from '../support/fixtures';
import { appUrl } from '../support/urls';

const NOW = new Date(`${TODAY}T09:00:00+05:30`);

/** One of the two apps being compared: its browser page and every API request it has sent. */
type App = { name: string; page: Page; requestsSent: string[] };

const test = base.extend<AppOptions>({
  apiURL: ['http://localhost:3001', { option: true }],
  otherURL: ['http://localhost:8081', { option: true }],
  otherApiURL: ['http://localhost:3002', { option: true }],
});

// ---------------------------------------------------------------------------------------------
// Turning an API request into one comparable line of text
// ---------------------------------------------------------------------------------------------

/**
 * Describes an API request as one line, so two apps' requests can be compared as text.
 * Example: "PATCH /api/leaves/L048 {"status":"Approved"}"
 *          "GET /api/leaves?_limit=5&_page=2&status=Pending&supervisorId=E1001"
 * Returns null for requests that are not API calls (pages, scripts, styles).
 */
function describeRequest(request: Request): string | null {
  const url = new URL(request.url());
  if (!url.pathname.startsWith('/api/')) {
    return null;
  }

  // Query parameters in alphabetical order: the order an app happens to write them in does not matter.
  const parameterTexts: string[] = [];
  for (const [name, value] of url.searchParams.entries()) {
    parameterTexts.push(`${name}=${value}`);
  }
  parameterTexts.sort();
  const query = parameterTexts.length > 0 ? '?' + parameterTexts.join('&') : '';

  // The data sent (for POST, PATCH), with its fields in alphabetical order. Timestamps are left
  // out: two apps never create something at exactly the same millisecond.
  let body = '';
  const sentText = request.postData();
  if (sentText) {
    const sentData = JSON.parse(sentText);
    delete sentData.createdAt;
    delete sentData.at;
    const fieldNamesInOrder = Object.keys(sentData).sort();
    body = ' ' + JSON.stringify(sentData, fieldNamesInOrder);
  }

  return `${request.method()} ${url.pathname}${query}${body}`;
}

// ---------------------------------------------------------------------------------------------
// Opening one app with the test data and a fixed "today"
// ---------------------------------------------------------------------------------------------

async function openApp(
  name: string, browser: Browser, api: APIRequestContext, appURL: string, apiURL: string,
): Promise<App> {
  // 1. Make sure this app's API holds the test data, then put the original data back.
  const metaResponse = await api.get(`${apiURL}/meta`);
  const meta = await metaResponse.json();
  expect(meta.today, `the ${name} app's API must hold the test data, built around ${TODAY}`).toBe(TODAY);
  await api.post(`${apiURL}/reset`);

  // 2. A fresh browser window for this app, with the same time zone, language, size and "today".
  const browserWindow = await browser.newContext({
    baseURL: appURL, timezoneId: 'Asia/Kolkata', locale: 'en-GB', viewport: { width: 1360, height: 900 },
  });
  const page = await browserWindow.newPage();
  await page.clock.install({ time: NOW });

  // 3. Write down every API request this app sends from now on.
  const app: App = { name, page, requestsSent: [] };
  page.on('request', (request) => {
    const description = describeRequest(request);
    if (description !== null) {
      app.requestsSent.push(description);
    }
  });
  return app;
}

// ---------------------------------------------------------------------------------------------
// Describing the screen
// ---------------------------------------------------------------------------------------------

const GRIDS = ['approvals-table', 'employee-list', 'leave-types-grid', 'organisation-grid'];
const GRID_ROWS = ['approval-row-', 'employee-row-', 'leave-type-row-', 'org-row-'];

/**
 * The text of every grid row on the screen, one line per row, top to bottom.
 * Example: "L045 Meera Pillai Annual 16 Mar 2026 – 18 Mar 2026 3 4 days Child school annual day Approve Reject"
 */
async function readGridRows(page: Page): Promise<string[]> {
  const rowTexts: string[] = [];
  for (const testIdStart of GRID_ROWS) {
    const texts = await elementsWithTestIdStartingWith(page, testIdStart).allInnerTexts();
    for (const text of texts) {
      rowTexts.push(text.replace(/\s+/g, ' ').trim());   // libraries put different spaces between cells
    }
  }
  return rowTexts;
}

/** Marks the grids as hidden for screen readers, so the outline taken next leaves them out. */
async function leaveGridsOutOfOutline(page: Page) {
  for (const testId of GRIDS) {
    const grids = page.getByTestId(testId);
    await grids.evaluateAll((found) => found.forEach((grid) => grid.setAttribute('aria-hidden', 'true')));
  }
}

// ---------------------------------------------------------------------------------------------
// Running the same steps on both apps and comparing
// ---------------------------------------------------------------------------------------------

async function runOnBothAppsAndCompare(
  apps: App[],
  steps: (page: Page) => Promise<void>,
  partOfScreenToCompare: (page: Page) => Locator,
) {
  // 1. Run the steps on each app in turn, then read the grid rows and take an outline of the rest.
  const screenOutlines: string[] = [];
  const gridRows: string[][] = [];
  for (const app of apps) {
    await steps(app.page);
    await app.page.waitForLoadState('networkidle');   // wait until the app has stopped sending requests
    gridRows.push(await readGridRows(app.page));
    await leaveGridsOutOfOutline(app.page);
    const outline = await partOfScreenToCompare(app.page).ariaSnapshot();
    screenOutlines.push(outline);
  }
  const [reference, candidate] = apps;
  const [referenceOutline, candidateOutline] = screenOutlines;

  // 2. The screens must have the same structure and text.
  expect(candidateOutline, `the ${candidate.name} app's screen differs from the ${reference.name} app's`)
    .toBe(referenceOutline);
  expect(gridRows[1], `the ${candidate.name} app's grid rows differ from the ${reference.name} app's`)
    .toEqual(gridRows[0]);

  // 3. The apps must send the same requests, the same number of times. The ORDER is not compared:
  //    after an action the app sends several requests at once (badge, recent actions, list),
  //    and which leaves first varies from run to run.
  const referenceRequests = [...reference.requestsSent].sort();
  const candidateRequests = [...candidate.requestsSent].sort();
  expect(candidateRequests, `the ${candidate.name} app sends different API requests from the ${reference.name} app`)
    .toEqual(referenceRequests);
}

// ---------------------------------------------------------------------------------------------
// The tests
// ---------------------------------------------------------------------------------------------

test.describe('Parity', () => {
  let apps: App[];

  test.beforeEach(async ({ browser, request, baseURL, apiURL, otherURL, otherApiURL }) => {
    if (!baseURL) {
      throw new Error('playwright.config.ts must set baseURL for the parity project');
    }
    const referenceApp = await openApp('reference', browser, request, baseURL, apiURL);
    const candidateApp = await openApp('candidate', browser, request, otherURL, otherApiURL);
    apps = [referenceApp, candidateApp];
  });

  test.afterEach(async () => {
    for (const app of apps) {
      await app.page.context().close();   // close that app's browser window
    }
  });

  test('apply for leave: form, rules and the saved request', { tag: '@apply' }, async () => {
    await runOnBothAppsAndCompare(apps, async (page) => {
      await page.goto(appUrl('/apply'));
      await page.getByTestId('apply-type').selectOption('Casual');
      await page.getByTestId('apply-from').fill('2026-05-08');
      await page.getByTestId('apply-to').fill('2026-05-08');
      await page.getByTestId('apply-reason').fill('Parity check request');
      await page.getByTestId('apply-submit').click();
      await expect(page.getByTestId('apply-success')).toBeVisible();
    }, (page) => page.locator('#main'));
  });

  test('approvals: list, approve, page 2', { tag: '@approvals' }, async () => {
    await runOnBothAppsAndCompare(apps, async (page) => {
      // Wait for the first screen to finish loading before switching user, so both apps send
      // the same requests. (With hash URLs, the next goto does not reload the page.)
      const recentActionsLoaded = page.waitForResponse((response) => response.url().includes('/api/actions'));
      await page.goto(appUrl('/apply'));
      await recentActionsLoaded;
      await page.getByTestId('user-switcher').selectOption('E1001');
      await page.goto(appUrl('/approvals'));
      await page.getByTestId('approve-L048').click();
      await expect(page.getByTestId('approval-row-L048')).toHaveCount(0);
      await page.getByTestId('approvals-pager-next').click();
      await expect(page.getByTestId('approvals-pager-summary')).toHaveText('Showing 6–10 of 13');
    }, (page) => page.locator('body'));
  });

  test('employees: list, filter, profile', { tag: '@search' }, async () => {
    await runOnBothAppsAndCompare(apps, async (page) => {
      await page.goto(appUrl('/employees'));
      await page.getByTestId('employee-team-filter').selectOption('Payments');
      await expect(page.getByTestId('employees-summary')).toHaveText('Showing 8 of 8');
      await page.getByTestId('employee-link-E1011').click();
      await expect(page.getByTestId('employee-profile')).toBeVisible();
    }, (page) => page.locator('body'));
  });

  test('employees: the filtered list', { tag: '@search' }, async () => {
    await runOnBothAppsAndCompare(apps, async (page) => {
      await page.goto(appUrl('/employees'));
      await page.getByTestId('employee-team-filter').selectOption('Payments');
      await expect(page.getByTestId('employees-summary')).toHaveText('Showing 8 of 8');
    }, (page) => page.locator('#main'));
  });

  test('calendar: month grid, filter, details', { tag: '@calendar' }, async () => {
    await runOnBothAppsAndCompare(apps, async (page) => {
      await page.goto(appUrl('/calendar?month=2026-03'));
      await page.getByTestId('calendar-team-filter').selectOption('Platform');
      await page.getByTestId('leave-chip-L045').first().click();
      await expect(page.getByTestId('leave-details')).toBeVisible();
    }, (page) => page.locator('#main'));
  });

  test('admin: the edited leave types grid', { tag: '@admin' }, async () => {
    await runOnBothAppsAndCompare(apps, async (page) => {
      const recentActionsLoaded = page.waitForResponse((response) => response.url().includes('/api/actions'));
      await page.goto(appUrl('/apply'));
      await recentActionsLoaded;
      await page.getByTestId('user-switcher').selectOption('E1001');
      await page.goto(appUrl('/admin/leave-types'));
      await expect(page.getByTestId('leave-type-annual-daysPerYear')).toHaveText('18');
    }, (page) => page.locator('#main'));
  });

  test('admin: edit a leave type, open the organisation tree', { tag: '@admin' }, async () => {
    await runOnBothAppsAndCompare(apps, async (page) => {
      const recentActionsLoaded = page.waitForResponse((response) => response.url().includes('/api/actions'));
      await page.goto(appUrl('/apply'));
      await recentActionsLoaded;
      await page.getByTestId('user-switcher').selectOption('E1001');
      await page.goto(appUrl('/admin/leave-types'));
      await page.getByTestId('leave-type-annual-daysPerYear').dblclick();
      await page.getByTestId('leave-type-row-annual').locator('input').fill('20');
      await page.keyboard.press('Enter');
      await page.getByTestId('leave-types-save').click();
      await expect(page.getByTestId('leave-types-message')).toHaveText('1 leave type saved.');
      await page.goto(appUrl('/admin/organisation'));
      await page.getByTestId('toggle-Banking').click();
      await expect(page.getByTestId('org-row-Payments')).toBeVisible();
    }, (page) => page.locator('#main'));
  });
});
