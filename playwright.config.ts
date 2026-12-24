import { defineConfig, devices } from '@playwright/test';
import type { AppOptions } from './e2e/support/fixtures';

// One suite, several targets. The specs only know URLs, visible text, roles and data-testid,
// so the same files run against the AngularJS app and the Angular 22 app.
//
//   npx playwright test --project=legacy     the AngularJS app
//   npx playwright test --project=modern     the Angular 22 app
//   npx playwright test --project=parity     both apps side by side
//
// Each app has its own API instance, started from the same test data (api/seed.json).
// Set PW_CHROME_PATH to use an installed Chrome instead of Playwright's own browser.

const chromePath = process.env.PW_CHROME_PATH;

const legacyServers = [
  { command: 'node api/server.js --port 3001 --db api/data/legacy.json', url: 'http://localhost:3001/meta', reuseExistingServer: true },
  { command: 'node tools/static-server.js --root legacy-app --port 8080 --api http://localhost:3001', url: 'http://localhost:8080/apply', reuseExistingServer: true },
];
// The Angular 22 app is built first, so the tests always run against the current code.
const modernServers = [
  { command: 'node api/server.js --port 3002 --db api/data/modern.json', url: 'http://localhost:3002/meta', reuseExistingServer: true },
  {
    command: 'npm --prefix modern-app run build && node tools/static-server.js --root modern-app/dist/modern-app/browser --port 4200 --api http://localhost:3002',
    url: 'http://localhost:4200/', reuseExistingServer: true, timeout: 180_000,
  },
];
// The legacy tests alone do not need the Angular 22 app, so they do not wait for its build.
const requestedProjects = process.argv.filter((argument) => argument.startsWith('--project='));
const onlyLegacyTests = requestedProjects.length > 0 && requestedProjects.every((argument) => argument === '--project=legacy');

export default defineConfig<AppOptions>({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,                    // tests of one app share its API, so they run one at a time
  retries: 0,                    // a flaky test is a bug to fix, not to retry
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    ...devices['Desktop Chrome'],
    viewport: { width: 1360, height: 900 },
    timezoneId: 'Asia/Kolkata',  // fixed time zone, so "today" and date text never drift
    locale: 'en-GB',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: chromePath ? { executablePath: chromePath } : {},
  },
  projects: [
    {
      name: 'legacy',
      testDir: './e2e/specs',
      use: { baseURL: 'http://localhost:8080', apiURL: 'http://localhost:3001' },
    },
    {
      name: 'modern',
      testDir: './e2e/specs',
      use: { baseURL: 'http://localhost:4200', apiURL: 'http://localhost:3002' },
    },
    {
      // The same steps in both apps. To compare the legacy app with a second copy of itself,
      // start that copy and set PARITY_OTHER_URL and PARITY_OTHER_API_URL.
      name: 'parity',
      testDir: './e2e/parity',
      use: {
        baseURL: 'http://localhost:8080', apiURL: 'http://localhost:3001',
        otherURL: process.env.PARITY_OTHER_URL || 'http://localhost:4200',
        otherApiURL: process.env.PARITY_OTHER_API_URL || 'http://localhost:3002',
      },
    },
  ],
  // Started automatically, or reused if already running (for example with npm run start:legacy).
  webServer: onlyLegacyTests ? legacyServers : [...legacyServers, ...modernServers],
});
