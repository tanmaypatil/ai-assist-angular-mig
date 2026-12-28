/* TEMPLATE. One parity test. Change the addresses, names and steps to your application. */
import { expect, test } from '@playwright/test';
import { compareApps } from './compare-apps';
import { replayApi } from './replay-api';
import { NEW_APP_URL, OLD_APP_URL } from './playwright.config';

test('orders: open the list, filter, go to page 2', { tag: '@orders' }, async ({ browser }) => {
  await compareApps(browser, {
    oldAppUrl: OLD_APP_URL,
    newAppUrl: NEW_APP_URL,
    now: new Date('2026-03-02T09:00:00-05:00'),
    isApiCall: (url) => url.pathname.startsWith('/api/'),
    fieldsToIgnore: ['createdAt', 'updatedAt'],

    // Every run starts from the same data. Here: recorded answers, see section 5 of the guide.
    prepare: async (page) => {
      await replayApi(page, 'recordings/orders.har', (url) => url.pathname.startsWith('/api/'));
    },

    steps: async (page) => {
      await page.goto('/#/orders');
      await page.getByLabel('Filter by customer').fill('Smith');
      await page.getByRole('button', { name: 'Page 2' }).click();
      await expect(page.getByText('Page 2 of 3')).toBeVisible();
    },
    partToCompare: (page) => page.getByRole('main'),
    grids: (page) => page.getByTestId('order-grid'),
    gridRows: (page) => page.getByTestId(/^order-row-/),
  });
});
