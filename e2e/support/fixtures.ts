import { test as base, expect, type APIRequestContext } from '@playwright/test';
import { AppShell } from '../pages/app-shell';
import { ApplyPage } from '../pages/apply-page';
import { ApprovalsPage } from '../pages/approvals-page';
import { EmployeesPage } from '../pages/employees-page';
import { ProfilePage } from '../pages/profile-page';
import { CalendarPage } from '../pages/calendar-page';

/** "Today" for every test. The test data in api/seed.json is built around this date. */
export const TODAY = '2026-03-02';
const NOW = new Date(`${TODAY}T09:00:00+05:30`);

export type AppOptions = {
  apiURL: string;        // this app's own API (reset and test setup go here, never to the other app's)
  otherURL: string;      // parity only: the app compared against
  otherApiURL: string;   // parity only: that app's API
};

type Fixtures = {
  api: Api;
  shell: AppShell;
  applyPage: ApplyPage;
  approvalsPage: ApprovalsPage;
  employeesPage: EmployeesPage;
  profilePage: ProfilePage;
  calendarPage: CalendarPage;
};

/** Talks to the mock API directly: test setup (reset, lower a balance) and checks (was it saved?). */
export class Api {
  constructor(private request: APIRequestContext, private baseURL: string) {}

  async reset() {
    const meta = await (await this.request.get(`${this.baseURL}/meta`)).json();
    if (meta.today !== TODAY) {
      throw new Error(`The API at ${this.baseURL} has data built around ${meta.today}, but the tests ` +
        `need the test data (${TODAY}). Stop the app and run the tests without the demo data.`);
    }
    const res = await this.request.post(`${this.baseURL}/reset`);
    expect(res.ok()).toBeTruthy();
  }

  async get<T = any>(path: string): Promise<T> {
    const res = await this.request.get(`${this.baseURL}${path}`);
    expect(res.ok(), `GET ${path}`).toBeTruthy();
    return res.json();
  }

  async patch(path: string, body: unknown) {
    const res = await this.request.patch(`${this.baseURL}${path}`, { data: body });
    expect(res.ok(), `PATCH ${path}`).toBeTruthy();
  }

  employee(id: string) { return this.get(`/employees/${id}`); }
  leave(id: string) { return this.get(`/leaves/${id}`); }
}

export const test = base.extend<Fixtures & AppOptions>({
  apiURL: ['http://localhost:3001', { option: true }],
  otherURL: ['http://localhost:8081', { option: true }],
  otherApiURL: ['http://localhost:3002', { option: true }],

  // Every test starts from the same data and the same "today".
  api: async ({ request, apiURL }, use) => {
    const api = new Api(request, apiURL);
    await api.reset();
    await use(api);
  },
  page: async ({ page, api }, use) => {
    void api;                              // make sure the reset happened first
    await page.clock.setFixedTime(NOW);
    await use(page);
  },

  shell: async ({ page }, use) => { await use(new AppShell(page)); },
  applyPage: async ({ page }, use) => { await use(new ApplyPage(page)); },
  approvalsPage: async ({ page }, use) => { await use(new ApprovalsPage(page)); },
  employeesPage: async ({ page }, use) => { await use(new EmployeesPage(page)); },
  profilePage: async ({ page }, use) => { await use(new ProfilePage(page)); },
  calendarPage: async ({ page }, use) => { await use(new CalendarPage(page)); },
});

export { expect };
