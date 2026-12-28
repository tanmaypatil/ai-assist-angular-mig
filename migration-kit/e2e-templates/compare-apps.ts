/*
 * TEMPLATE. Runs the same steps in the old and the new app and compares:
 *   1. the screen, as the outline a screen reader sees (headings, labels, buttons, text)
 *   2. the rows of data grids, as text, because two grid libraries never build the same outline
 *   3. the API requests: same addresses, same parameters, same data
 * It finds differences nobody thought of writing a test for.
 */
import { expect, type Browser, type BrowserContextOptions, type Locator, type Page, type Request } from '@playwright/test';

export interface Comparison {
  oldAppUrl: string;
  newAppUrl: string;
  now: Date;                                      // "today" for both apps, so dates never differ
  isApiCall: (url: URL) => boolean;               // which requests to compare
  fieldsToIgnore: string[];                       // fields that differ on every run, such as 'createdAt'
  steps: (page: Page) => Promise<void>;           // what the user does, ending with the screen to compare
  partToCompare: (page: Page) => Locator;         // usually the main area of the page
  grids?: (page: Page) => Locator;                // data grids: left out of the outline
  gridRows?: (page: Page) => Locator;             // their rows: compared as text
  prepare?: (page: Page, appUrl: string) => Promise<void>;   // reset the data, sign in, replay traffic
  browserOptions?: BrowserContextOptions;
}

interface Observed {
  outline: string;
  rows: string[];
  requests: string[];
}

export async function compareApps(browser: Browser, comparison: Comparison): Promise<void> {
  const oldApp = await observe(browser, comparison, comparison.oldAppUrl);
  const newApp = await observe(browser, comparison, comparison.newAppUrl);

  expect(newApp.outline, 'the screen of the new app differs').toBe(oldApp.outline);
  expect(newApp.rows, 'the grid rows of the new app differ').toEqual(oldApp.rows);
  // Sorted: requests sent at the same moment leave in a random order.
  expect(newApp.requests.sort(), 'the new app sends different requests').toEqual(oldApp.requests.sort());
}

/** Does the steps in one app, in a fresh browser window, and describes what it saw. */
async function observe(browser: Browser, comparison: Comparison, appUrl: string): Promise<Observed> {
  const browserWindow = await browser.newContext({ ...comparison.browserOptions, baseURL: appUrl });
  const page = await browserWindow.newPage();
  await page.clock.install({ time: comparison.now });
  await comparison.prepare?.(page, appUrl);

  const requests: string[] = [];
  page.on('request', (request) => {
    if (comparison.isApiCall(new URL(request.url()))) {
      requests.push(describeRequest(request, comparison.fieldsToIgnore));
    }
  });

  await comparison.steps(page);
  await page.waitForLoadState('networkidle');
  const rows = await readRows(page, comparison);
  await hideGridsFromOutline(page, comparison);
  const outline = await comparison.partToCompare(page).ariaSnapshot();

  await browserWindow.close();
  return { outline, rows, requests };
}

async function readRows(page: Page, comparison: Comparison): Promise<string[]> {
  if (!comparison.gridRows) { return []; }
  const texts = await comparison.gridRows(page).allInnerTexts();
  return texts.map((text) => text.replace(/\s+/g, ' ').trim());   // libraries put different spaces between cells
}

async function hideGridsFromOutline(page: Page, comparison: Comparison): Promise<void> {
  if (!comparison.grids) { return; }
  await comparison.grids(page).evaluateAll((grids) => {
    for (const grid of grids) { grid.setAttribute('aria-hidden', 'true'); }
  });
}

/** One request as one line, e.g. "GET /api/orders?page=2&status=Open" or "PATCH /api/orders/7 {...}". */
function describeRequest(request: Request, fieldsToIgnore: string[]): string {
  const url = new URL(request.url());
  url.searchParams.sort();   // the order of parameters has no meaning
  const query = decodeURIComponent(url.searchParams.toString());
  const body = describeBody(request.postData(), fieldsToIgnore);
  return `${request.method()} ${url.pathname}${query ? '?' + query : ''}${body}`;
}

function describeBody(sent: string | null, fieldsToIgnore: string[]): string {
  if (!sent) { return ''; }
  let data: unknown;
  try {
    data = JSON.parse(sent);
  } catch {
    return ` ${sent}`;   // a form or a file, not JSON
  }
  return ` ${JSON.stringify(sortFields(data, fieldsToIgnore))}`;
}

/** The same data with its fields in alphabetical order, at every level, without the ignored ones. */
function sortFields(data: unknown, fieldsToIgnore: string[]): unknown {
  if (Array.isArray(data)) { return data.map((item) => sortFields(item, fieldsToIgnore)); }
  if (data === null || typeof data !== 'object') { return data; }
  const fields = Object.entries(data)
    .filter(([name]) => !fieldsToIgnore.includes(name))
    .sort(([nameA], [nameB]) => nameA.localeCompare(nameB))
    .map(([name, value]) => [name, sortFields(value, fieldsToIgnore)]);
  return Object.fromEntries(fields);
}
