import { test as base, expect, type Browser, type Page, type Request } from '@playwright/test';
import { TODAY, type AppOptions } from '../support/fixtures';

// Parity: the same steps on two apps, compared side by side. The functional specs check what
// one app does; these check that both apps do the SAME thing, including the exact API requests.
//
// Until Phase 4 both sides are the legacy app (on :8080 and :8081, each with its own API):
// these tests must pass that way first, or they would send the migration chasing false
// differences. In Phase 4 the second side becomes the Angular 22 app (PARITY_OTHER_URL).

const NOW = new Date(`${TODAY}T09:00:00+05:30`);
type Side = { name: string; page: Page; requests: string[] };

const test = base.extend<AppOptions>({
  apiURL: ['http://localhost:3001', { option: true }],
  otherURL: ['http://localhost:8081', { option: true }],
  otherApiURL: ['http://localhost:3002', { option: true }],
});

/** Records every API request as "METHOD /path?sorted-params body", so two apps can be compared. */
function record(req: Request, into: string[]) {
  const url = new URL(req.url());
  if (!url.pathname.startsWith('/api/')) { return; }
  const params = [...url.searchParams.entries()].sort(([a, va], [b, vb]) => (a + va).localeCompare(b + vb))
    .map(([k, v]) => `${k}=${v}`).join('&');
  let body = req.postData() || '';
  if (body) {
    const parsed = JSON.parse(body);
    delete parsed.createdAt; delete parsed.at;   // timestamps differ by milliseconds
    body = ' ' + JSON.stringify(parsed, Object.keys(parsed).sort());
  }
  into.push(`${req.method()} ${url.pathname}${params ? '?' + params : ''}${body}`);
}

async function openSide(browser: Browser, name: string, baseURL: string, apiURL: string, request: any): Promise<Side> {
  const meta = await (await request.get(`${apiURL}/meta`)).json();
  expect(meta.today, `${name} API must hold the test data`).toBe(TODAY);
  await request.post(`${apiURL}/reset`);
  const context = await browser.newContext({ baseURL, timezoneId: 'Asia/Kolkata', locale: 'en-GB', viewport: { width: 1360, height: 900 } });
  const page = await context.newPage();
  await page.clock.setFixedTime(NOW);
  const requests: string[] = [];
  page.on('request', (r) => record(r, requests));
  return { name, page, requests };
}

/** Runs the same steps on both apps, then compares the screen structure and the API requests. */
async function compare(
  sides: Side[],
  steps: (page: Page) => Promise<void>,
  screen: (page: Page) => ReturnType<Page['locator']>,
) {
  const snapshots: string[] = [];
  for (const side of sides) {
    await steps(side.page);
    await side.page.waitForLoadState('networkidle');
    snapshots.push(await screen(side.page).ariaSnapshot());
  }
  expect(snapshots[1], 'screen structure differs between the two apps').toBe(snapshots[0]);

  // Same requests, the same number of times. The ORDER is not compared: after an action the app
  // sends several requests at once (badge, recent actions, list), and which leaves first varies.
  const referenceRequests = [...sides[0].requests].sort();
  const candidateRequests = [...sides[1].requests].sort();
  expect(candidateRequests, 'API requests differ between the two apps').toEqual(referenceRequests);
}

test.describe('Parity', () => {
  let sides: Side[];

  test.beforeEach(async ({ browser, request, baseURL, apiURL, otherURL, otherApiURL }) => {
    sides = [
      await openSide(browser, 'reference', baseURL!, apiURL, request),
      await openSide(browser, 'candidate', otherURL, otherApiURL, request),
    ];
  });

  test.afterEach(async () => { for (const s of sides) { await s.page.context().close(); } });

  test('apply for leave: form, rules and the saved request', { tag: '@apply' }, async () => {
    await compare(sides, async (page) => {
      await page.goto('/apply');
      await page.getByTestId('apply-type').selectOption('Casual');
      await page.getByTestId('apply-from').fill('2026-05-08');
      await page.getByTestId('apply-to').fill('2026-05-08');
      await page.getByTestId('apply-reason').fill('Parity check request');
      await page.getByTestId('apply-submit').click();
      await expect(page.getByTestId('apply-success')).toBeVisible();
    }, (page) => page.locator('#main'));
  });

  test('approvals: list, approve, page 2', { tag: '@approvals' }, async () => {
    await compare(sides, async (page) => {
      await page.goto('/apply');
      await page.getByTestId('user-switcher').selectOption('E1001');
      await page.goto('/approvals');
      await page.getByTestId('approve-L048').click();
      await expect(page.getByTestId('approval-row-L048')).toHaveCount(0);
      await page.getByTestId('approvals-pager-next').click();
      await expect(page.getByTestId('approvals-pager-summary')).toHaveText('Showing 6–10 of 13');
    }, (page) => page.locator('body'));
  });

  test('employees: list, filter, profile', { tag: '@search' }, async () => {
    await compare(sides, async (page) => {
      await page.goto('/employees');
      await page.getByTestId('employee-team-filter').selectOption('Payments');
      await expect(page.getByTestId('employees-pager-summary')).toHaveText('Showing 1–5 of 8');
      await page.getByTestId('employee-link-E1011').click();
      await expect(page.getByTestId('employee-profile')).toBeVisible();
    }, (page) => page.locator('body'));
  });

  test('calendar: month grid, filter, details', { tag: '@calendar' }, async () => {
    await compare(sides, async (page) => {
      await page.goto('/calendar?month=2026-03');
      await page.getByTestId('calendar-team-filter').selectOption('Platform');
      await page.getByTestId('leave-chip-L045').first().click();
      await expect(page.getByTestId('leave-details')).toBeVisible();
    }, (page) => page.locator('#main'));
  });
});
