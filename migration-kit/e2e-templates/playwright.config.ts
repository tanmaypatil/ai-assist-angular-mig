import { defineConfig } from '@playwright/test';

/**
 * TEMPLATE. The same tests run against both apps: only the address differs.
 *   npx playwright test --project=old      the AngularJS app
 *   npx playwright test --project=new      the migrated app
 *   npx playwright test --project=parity   the same steps in both, compared side by side
 * Put the addresses in the environment, or change the defaults below.
 */
const OLD_APP_URL = process.env.OLD_APP_URL ?? 'http://localhost:8080';
const NEW_APP_URL = process.env.NEW_APP_URL ?? 'http://localhost:4200';

export default defineConfig({
  testDir: '.',
  workers: 1,            // tests share one set of data, so they run one after the other
  retries: 0,            // a test that passes only sometimes must be fixed, not repeated
  use: {
    timezoneId: 'America/New_York',   // the time zone your users work in
    locale: 'en-US',
    viewport: { width: 1360, height: 900 },
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'old', testDir: './specs', use: { baseURL: OLD_APP_URL } },
    { name: 'new', testDir: './specs', use: { baseURL: NEW_APP_URL } },
    { name: 'parity', testDir: './parity' },
  ],
});

export { OLD_APP_URL, NEW_APP_URL };
