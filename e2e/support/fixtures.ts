/*
 * HOW THIS FILE WORKS (written for Java developers)
 *
 * Playwright "fixtures" are like Spring beans, with a fresh instance for every test.
 *
 *   1. The map at the bottom, base.extend({ ... }), lists NAME -> FACTORY FUNCTION.
 *   2. A test asks for objects by name:
 *          test('...', async ({ applyPage, api }) => { ... })
 *   3. Playwright calls the matching factory functions. Each factory builds its object and
 *      passes it to runTheTest(...); the test receives exactly that object.
 *   4. runTheTest(...) runs the test in the middle, like joinPoint.proceed() in Spring
 *      @Around advice: code above it is set-up, code below it would be clean-up.
 *
 * One Playwright rule: a factory's FIRST parameter must be written as { name1, name2 }.
 * Playwright reads those names to know what the factory needs (as Spring reads @Bean
 * method parameters). It is the only shortcut syntax in this file, and it is required.
 */
import { test as base, expect, type APIRequestContext, type Page } from '@playwright/test';
import { AppShell } from '../pages/app-shell';
import { ApplyPage } from '../pages/apply-page';
import { ApprovalsPage } from '../pages/approvals-page';
import { EmployeesPage } from '../pages/employees-page';
import { ProfilePage } from '../pages/profile-page';
import { CalendarPage } from '../pages/calendar-page';
import { LeaveTypesPage } from '../pages/leave-types-page';
import { OrganisationPage } from '../pages/organisation-page';

/** "Today" for every test. The test data in api/seed.json is built around this date. */
export const TODAY = '2026-03-02';
const NOW = new Date(`${TODAY}T09:00:00+05:30`);

/** Settings that differ per project in playwright.config.ts (legacy, modern, parity). */
export type AppOptions = {
  apiURL: string;        // this app's own API (reset and test setup go here, never to the other app's)
  otherURL: string;      // parity only: the app compared against
  otherApiURL: string;   // parity only: that app's API
};

/** Everything a test can ask for by name. */
type Fixtures = {
  startEveryTestTheSameWay: void;
  api: Api;
  shell: AppShell;
  applyPage: ApplyPage;
  approvalsPage: ApprovalsPage;
  employeesPage: EmployeesPage;
  profilePage: ProfilePage;
  calendarPage: CalendarPage;
  leaveTypesPage: LeaveTypesPage;
  organisationPage: OrganisationPage;
};

// ---------------------------------------------------------------------------------------------
// The API helper: talks to the mock API directly, to set things up and to check what was saved.
// ---------------------------------------------------------------------------------------------

export class Api {
  constructor(private request: APIRequestContext, private baseURL: string) {}

  /** Puts back the original test data. Refuses to run against demo data, with a clear message. */
  async reset() {
    const metaResponse = await this.request.get(`${this.baseURL}/meta`);
    const meta = await metaResponse.json();
    if (meta.today !== TODAY) {
      throw new Error(`The API at ${this.baseURL} has data built around ${meta.today}, but the tests ` +
        `need the test data (${TODAY}). Stop the app and run the tests without the demo data.`);
    }
    const resetResponse = await this.request.post(`${this.baseURL}/reset`);
    expect(resetResponse.ok()).toBeTruthy();
  }

  async get<T = any>(path: string): Promise<T> {
    const response = await this.request.get(`${this.baseURL}${path}`);
    expect(response.ok(), `GET ${path}`).toBeTruthy();
    return response.json();
  }

  async patch(path: string, body: unknown) {
    const response = await this.request.patch(`${this.baseURL}${path}`, { data: body });
    expect(response.ok(), `PATCH ${path}`).toBeTruthy();
  }

  employee(id: string) { return this.get(`/employees/${id}`); }
  leave(id: string) { return this.get(`/leaves/${id}`); }
}

// ---------------------------------------------------------------------------------------------
// Factory functions, one per name. Each builds an object and hands it to runTheTest(...).
// ---------------------------------------------------------------------------------------------

/** Runs before EVERY test, even when the test does not ask for it (see "auto" below). */
async function startEveryTestTheSameWay(
  { api, page }: { api: Api; page: Page },
  runTheTest: () => Promise<void>,
) {
  await api.reset();                    // 1. put back the original test data
  await page.clock.install({ time: NOW });   // 2. "today" is Monday 2 March 2026, 9 am
  await runTheTest();                   // 3. run the test (it also gets a fresh browser)
}

async function createApi(
  { request, apiURL }: { request: APIRequestContext; apiURL: string },
  runTheTest: (api: Api) => Promise<void>,
) {
  const api = new Api(request, apiURL);
  await runTheTest(api);
}

async function createAppShell({ page }: { page: Page }, runTheTest: (shell: AppShell) => Promise<void>) {
  const shell = new AppShell(page);
  await runTheTest(shell);
}

async function createApplyPage({ page }: { page: Page }, runTheTest: (applyPage: ApplyPage) => Promise<void>) {
  const applyPage = new ApplyPage(page);
  await runTheTest(applyPage);
}

async function createApprovalsPage({ page }: { page: Page }, runTheTest: (approvalsPage: ApprovalsPage) => Promise<void>) {
  const approvalsPage = new ApprovalsPage(page);
  await runTheTest(approvalsPage);
}

async function createEmployeesPage({ page }: { page: Page }, runTheTest: (employeesPage: EmployeesPage) => Promise<void>) {
  const employeesPage = new EmployeesPage(page);
  await runTheTest(employeesPage);
}

async function createProfilePage({ page }: { page: Page }, runTheTest: (profilePage: ProfilePage) => Promise<void>) {
  const profilePage = new ProfilePage(page);
  await runTheTest(profilePage);
}

async function createCalendarPage({ page }: { page: Page }, runTheTest: (calendarPage: CalendarPage) => Promise<void>) {
  const calendarPage = new CalendarPage(page);
  await runTheTest(calendarPage);
}

async function createLeaveTypesPage({ page }: { page: Page }, runTheTest: (leaveTypesPage: LeaveTypesPage) => Promise<void>) {
  const leaveTypesPage = new LeaveTypesPage(page);
  await runTheTest(leaveTypesPage);
}

async function createOrganisationPage({ page }: { page: Page }, runTheTest: (organisationPage: OrganisationPage) => Promise<void>) {
  const organisationPage = new OrganisationPage(page);
  await runTheTest(organisationPage);
}

// ---------------------------------------------------------------------------------------------
// The map: NAME a test can ask for -> the FACTORY that builds it.
// ---------------------------------------------------------------------------------------------

export const test = base.extend<Fixtures & AppOptions>({
  // Settings: [default value, { option: true }] means "playwright.config.ts may override this per project".
  apiURL: ['http://localhost:3001', { option: true }],
  otherURL: ['http://localhost:8081', { option: true }],
  otherApiURL: ['http://localhost:3002', { option: true }],

  // [factory, { auto: true }] means "run this for every test, even if the test does not ask for it".
  startEveryTestTheSameWay: [startEveryTestTheSameWay, { auto: true }],

  api: createApi,
  shell: createAppShell,
  applyPage: createApplyPage,
  approvalsPage: createApprovalsPage,
  employeesPage: createEmployeesPage,
  profilePage: createProfilePage,
  calendarPage: createCalendarPage,
  leaveTypesPage: createLeaveTypesPage,
  organisationPage: createOrganisationPage,
});

export { expect };
