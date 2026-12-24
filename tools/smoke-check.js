const { chromium } = require('playwright-core');
// Phase 1 smoke check for the legacy app. Not the Phase 2 test suite: a quick click-through of every
// screen and shared feature. Needs the legacy app on :8080 and its API on :3001 (npm run start:legacy).
//   npm i --no-save playwright-core && node tools/smoke-check.js
const BASE = process.env.BASE_URL || 'http://localhost:8080';
const API = process.env.API_URL || 'http://localhost:3001';
const results = [];
const ok = (name, cond, extra = '') => results.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  (' + extra + ')' : ''}`);

(async () => {
  require('fs').mkdirSync('screenshots', { recursive: true });
  const meta = await (await fetch(API + '/meta')).json();
  if (meta.today !== '2026-03-02') {
    console.log(`The smoke check expects the default data (today = 2026-03-02), but the API was started with data for ${meta.today}.`);
    console.log('Restart with: npm run start:legacy');
    process.exit(1);
  }
  await fetch(API + '/reset', { method: 'POST' });
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, channel: process.env.CHROME_PATH ? undefined : 'chrome' });
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, timezoneId: 'Asia/Kolkata' });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-03-02T09:00:00+05:30'));
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const t = (id) => page.getByTestId(id);
  const until = (fn) => page.waitForFunction(fn, null, { timeout: 4000 }).catch(() => {});
  const shot = (n) => page.screenshot({ path: `screenshots/${n}.png`, fullPage: true });

  // Apply
  await page.goto(BASE + '/');
  await t('page-title').waitFor();
  ok('Root redirects to /apply', page.url().endsWith('/apply'));
  ok('Breadcrumb on apply', (await t('breadcrumbs').innerText()).includes('Home'), await t('breadcrumbs').innerText());
  ok('My requests pager summary', (await t('my-requests-pager-summary').innerText()).includes('of 12'), await t('my-requests-pager-summary').innerText());
  ok('Prev disabled on page 1', await t('my-requests-pager-prev').isDisabled());
  await shot('01-apply');

  // Validation
  await t('apply-from').fill('2026-02-20');
  await t('apply-to').fill('2026-02-19');
  ok('Past error', await t('apply-error-past').isVisible());
  ok('Range error', await t('apply-error-range').isVisible());
  ok('Submit disabled', await t('apply-submit').isDisabled());
  // Fri to Mon = 2 working days; pick a week with no existing request
  const mine = await (await fetch(API + '/leaves?empId=E1003&status=Pending&status=Approved')).json();
  results.push('INFO  Priya active leaves: ' + mine.map((l) => `${l.id} ${l.from}..${l.to}`).join(', '));
  await t('apply-from').fill('2026-05-08');
  await t('apply-to').fill('2026-05-11');
  ok('Fri-Mon = 2 working days', (await t('apply-working-days').innerText()).includes('2'), await t('apply-working-days').innerText());
  await t('apply-reason').fill('short');
  ok('Reason error', await t('apply-error-reason').isVisible());
  await t('apply-reason').fill('Cousin wedding in Pune');
  ok('Submit enabled', await t('apply-submit').isEnabled());
  await t('apply-submit').click();
  await t('apply-success').waitFor();
  ok('Submitted', (await t('apply-success').innerText()).includes('L051'), await t('apply-success').innerText());
  ok('New request at top', await t('my-request-L051').isVisible());
  ok('Dates shown exactly as stored', (await t('my-request-L051').innerText()).includes('08 May 2026 – 11 May 2026'), await t('my-request-L051').innerText());
  await page.waitForFunction(() => document.querySelector('[data-testid="recent-actions"]').innerText.includes('L051'), null, { timeout: 3000 }).catch(() => {});
  ok('Recent action recorded', (await t('recent-actions').innerText()).includes('L051'));
  // overlap
  await t('apply-from').fill('2026-05-11');
  await t('apply-to').fill('2026-05-12');
  await t('apply-reason').fill('Another family trip');
  ok('Overlap error', await t('apply-error-overlap').isVisible(), await t('apply-error-overlap').innerText().catch(() => ''));
  // balance
  await t('apply-type').selectOption('Casual');
  await t('apply-from').fill('2026-06-01');
  await t('apply-to').fill('2026-06-30');
  ok('Balance error', await t('apply-error-balance').isVisible(), await t('apply-error-balance').innerText().catch(() => ''));
  // paging
  await t('my-requests-pager-next').click();
  await page.waitForURL(/page=2/);
  ok('Page 2 in URL', page.url().includes('page=2'));
  await page.goBack();
  await page.waitForURL((u) => !u.toString().includes('page='));
  ok('Back returns to page 1', !page.url().includes('page='));
  // cancel
  await t('cancel-L051').click();
  await page.waitForTimeout(300);
  ok('Cancelled', (await t('my-request-L051').innerText()).includes('Cancelled'));

  // Employee role cannot open approvals; no Approvals in nav
  ok('Employee has no Approvals link', (await t('nav-approvals').count()) === 0);
  await page.goto(BASE + '/#/approvals');
  await page.waitForURL(/\/apply/);
  ok('Employee redirected from /approvals', page.url().endsWith('/apply'));

  // Switch to supervisor
  await t('user-switcher').selectOption('E1001');
  await t('nav-approvals').waitFor();
  await until(() => document.querySelector('[data-testid="nav-approvals-badge"]').innerText.trim() === '14');
  ok('Supervisor badge', (await t('nav-approvals-badge').innerText()).trim() === '14', await t('nav-approvals-badge').innerText());
  ok('Supervisor recent actions empty', await t('recent-actions-empty').isVisible());
  await t('nav-approvals').click();
  await t('approvals-table').waitFor();
  ok('Approvals count', (await t('approvals-count').innerText()).includes('14'));
  ok('Approvals nav aria-current', (await t('nav-approvals').getAttribute('aria-current')) === 'page');
  await shot('02-approvals');
  // reject needs comment
  const firstRow = await page.locator('[data-testid^="approval-row-"]').first().getAttribute('data-testid');
  const id = firstRow.replace('approval-row-', '');
  await t('reject-' + id).click();
  await t('reject-confirm').click();
  ok('Reject needs comment', await t('reject-error').isVisible());
  await t('reject-comment').fill('Release week');
  await t('reject-confirm').click();
  await page.waitForTimeout(400);
  ok('Rejected row gone', (await t('approval-row-' + id).count()) === 0);
  // approve and balance deducted
  const row2 = (await page.locator('[data-testid^="approval-row-"]').first().getAttribute('data-testid')).replace('approval-row-', '');
  const leave = await (await fetch(API + '/leaves/' + row2)).json();
  const before = await (await fetch(API + '/employees/' + leave.empId)).json();
  await t('approve-' + row2).click();
  await page.waitForTimeout(500);
  const after = await (await fetch(API + '/employees/' + leave.empId)).json();
  const k = leave.type.toLowerCase();
  ok('Approve deducts balance', after.balance[k] === before.balance[k] - leave.days, `${before.balance[k]} -> ${after.balance[k]}`);
  await until(() => document.querySelector('[data-testid="nav-approvals-badge"]').innerText.trim() === '12');
  ok('Badge now 12', (await t('nav-approvals-badge').innerText()).trim() === '12');
  // emptied last page: 12 pending, go to page 3 (2 rows), approve both
  await page.goto(BASE + '/#/approvals?page=3');
  await t('approvals-table').waitFor();
  for (let i = 0; i < 2; i++) {
    const r = (await page.locator('[data-testid^="approval-row-"]').first().getAttribute('data-testid')).replace('approval-row-', '');
    await t('approve-' + r).click();
    await page.waitForTimeout(500);
  }
  ok('Empty last page moves back', page.url().includes('page=2'), page.url());
  // employee link
  const empLink = page.locator('[data-testid^="approval-employee-"]').first();
  const href = await empLink.getAttribute('href');
  ok('Employee link is real href', /^#\/employees\/E\d{4}$/.test(href), href);
  await empLink.click();
  await t('employee-profile').waitFor();
  ok('Profile breadcrumb has name', /Employees.*\(E\d{4}\)/s.test(await t('breadcrumbs').innerText()), (await t('breadcrumbs').innerText()).replace(/\s+/g, ' '));
  ok('Employees nav active on child', (await t('nav-employees').getAttribute('aria-current')) === 'page');
  await page.goBack();
  await page.waitForURL(/approvals\?page=2/);
  ok('Back returns to approvals page 2', page.url().includes('approvals?page=2'));
  ok('Recent actions max 5', (await t('recent-action').count()) <= 5, String(await t('recent-action').count()));
  await until(() => document.querySelector('[data-testid="recent-action"]').innerText.startsWith('Viewed'));
  const firstAction = await t('recent-action').first().innerText();
  ok('Newest action first', firstAction.startsWith('Viewed'), firstAction);

  // Employees
  await t('nav-employees').click();
  await t('employee-list').waitFor();
  ok('Employees pager 16', (await t('employees-pager-summary').innerText()).includes('of 16'));
  await t('employees-pager-page-3').click();
  await page.waitForURL(/page=3/);
  await t('employee-team-filter').selectOption('Payments');
  await page.waitForURL((u) => u.toString().includes('team=Payments'));
  ok('Filter resets page', !page.url().includes('page='), page.url());
  await t('employee-search-input').fill('X12');
  await t('employee-search-submit').click();
  ok('Format error', await t('employee-search-format-error').isVisible());
  await t('employee-search-input').fill('E9999');
  await t('employee-search-submit').click();
  await t('employee-not-found').waitFor();
  ok('Not found', (await t('not-found-id').innerText()) === 'E9999');
  await page.goto(BASE + '/#/employees/E1003');
  await t('employee-profile').waitFor();
  ok('Deep link profile', (await t('page-title').innerText()).includes('Priya Sharma'));
  await shot('03-profile');
  const pl = page.locator('[data-testid^="profile-leave-link-"]').first();
  const plHref = await pl.getAttribute('href');
  await pl.click();
  await t('calendar-grid').waitFor();
  ok('Profile leave -> calendar with highlight', page.url().includes('highlight='), plHref);
  ok('Highlighted chip', (await page.locator('[data-highlighted="true"]').count()) > 0);
  ok('Details shown for highlight', await t('leave-details').isVisible());

  // Calendar
  await page.goto(BASE + '/#/calendar');
  await t('calendar-grid').waitFor();
  ok('Default month March 2026', (await t('calendar-month-label').innerText()) === 'March 2026');
  ok('Weekend shaded', (await t('calendar-day-2026-03-07').getAttribute('data-weekend')) === 'true');
  const chipsAll = await page.locator('[data-testid^="leave-chip-"]').count();
  await t('calendar-team-filter').selectOption('Platform');
  await page.waitForTimeout(300);
  const chipsPlatform = await page.locator('[data-testid^="leave-chip-"]').count();
  ok('Team filter reduces chips', chipsPlatform < chipsAll, `${chipsAll} -> ${chipsPlatform}`);
  await t('calendar-next').click();
  await page.waitForTimeout(300);
  ok('Next month', (await t('calendar-month-label').innerText()) === 'April 2026');
  await page.locator('[data-testid^="leave-chip-"]').first().click();
  ok('Chip opens details', await t('leave-details').isVisible());
  await shot('04-calendar');

  // Nav collapse survives reload
  await t('nav-toggle').click();
  await page.reload();
  await t('side-nav').waitFor();
  ok('Collapsed after reload', (await t('side-nav').getAttribute('data-collapsed')) === 'true');
  await shot('05-collapsed');
  await t('nav-toggle').click();

  // Recent actions per user and after reload
  await t('user-switcher').selectOption('E1003');
  await page.waitForTimeout(400);
  ok('Priya actions back', (await t('recent-actions').innerText()).includes('L051'));
  await page.reload();
  await t('recent-actions').waitFor();
  await page.waitForTimeout(300);
  ok('User and actions survive reload', (await t('recent-actions').innerText()).includes('L051'));

  // ---- Review decisions (19 Dec 2026) ----
  await fetch(API + '/reset', { method: 'POST' });
  const all = await (await fetch(API + '/leaves?empId=E1003&status=Pending')).json();
  const pendingCasual = all.filter((l) => l.type === 'Casual').reduce((n, l) => n + l.days, 0);
  const priya = await (await fetch(API + '/employees/E1003')).json();
  await t('user-switcher').selectOption('E1003');
  await page.goto(BASE + '/#/apply');
  await t('apply-form').waitFor();
  await t('apply-type').selectOption('Casual');
  ok('Balance hint shows pending days', (await t('apply-balance').innerText()).includes(`${pendingCasual} already pending`), await t('apply-balance').innerText());
  // ask for exactly (balance - pending + 1) working days in a free week: must be refused
  const want = priya.balance.casual - pendingCasual + 1;
  const mondays = ['2026-06-01', '2026-06-02', '2026-06-03', '2026-06-04', '2026-06-05', '2026-06-08', '2026-06-09', '2026-06-10'];
  await t('apply-from').fill('2026-06-01');
  await t('apply-to').fill(mondays[want - 1]);
  await t('apply-reason').fill('Checking the pending rule');
  ok('Pending requests count against balance', await t('apply-error-balance').isVisible(),
    `${want} days, balance ${priya.balance.casual}, pending ${pendingCasual}: ` + await t('apply-error-balance').innerText().catch(() => 'no error'));

  // approval blocked when balance is short
  await t('user-switcher').selectOption('E1001');
  await page.goto(BASE + '/#/approvals');
  await t('approvals-table').waitFor();
  const shortId = (await page.locator('[data-testid^="approval-row-"]').first().getAttribute('data-testid')).replace('approval-row-', '');
  const shortLeave = await (await fetch(API + '/leaves/' + shortId)).json();
  const emp = await (await fetch(API + '/employees/' + shortLeave.empId)).json();
  const lowered = Object.assign({}, emp.balance, { [shortLeave.type.toLowerCase()]: shortLeave.days - 1 });
  await fetch(API + '/employees/' + emp.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ balance: lowered }) });
  await t('approve-' + shortId).click();
  await t('approve-error-' + shortId).waitFor({ timeout: 3000 }).catch(() => {});
  ok('Approval blocked when balance is short', await t('approve-error-' + shortId).isVisible().catch(() => false), await t('approve-error-' + shortId).innerText().catch(() => 'no error'));
  const after2 = await (await fetch(API + '/leaves/' + shortId)).json();
  ok('Blocked approval changes nothing', after2.status === 'Pending');

  // managers' own requests are approved automatically
  const anitaBefore = await (await fetch(API + '/employees/E1001')).json();
  const badgeBefore = (await t('nav-approvals-badge').innerText()).trim();
  await page.goto(BASE + '/#/apply');
  await t('apply-form').waitFor();
  ok('Manager note shown', await t('apply-manager-note').isVisible());
  await t('apply-from').fill('2026-05-18');
  await t('apply-to').fill('2026-05-19');
  await t('apply-reason').fill('Manager offsite travel');
  await t('apply-submit').click();
  await t('apply-success').waitFor();
  ok('Manager request approved automatically', (await t('apply-success').innerText()).includes('approved automatically'), await t('apply-success').innerText());
  const anitaAfter = await (await fetch(API + '/employees/E1001')).json();
  ok('Manager balance deducted', anitaAfter.balance.annual === anitaBefore.balance.annual - 2, `${anitaBefore.balance.annual} -> ${anitaAfter.balance.annual}`);
  await page.waitForTimeout(300);
  ok('Not added to anyone\'s approvals', (await t('nav-approvals-badge').innerText()).trim() === badgeBefore);

  // ---- App-wide error banner ----
  await page.goto(BASE + '/#/employees/E9999');
  await t('employee-not-found').waitFor();
  ok('Expected 404 shows no banner', (await t('error-banner').count()) === 0);
  await page.goto(BASE + '/#/apply');
  await t('apply-form').waitFor();
  await page.route('**/api/leaves**', (r) => r.fulfill({ status: 500, body: 'boom' }));
  await t('my-requests-pager-next').click().catch(() => {});
  await page.goto(BASE + '/#/approvals?page=1').catch(() => {});
  await t('error-banner').waitFor({ timeout: 3000 }).catch(() => {});
  ok('Server error shows banner', ((await t('error-banner').innerText().catch(() => '')) || '').includes('error 500'), await t('error-banner').innerText().catch(() => 'no banner'));
  await page.unroute('**/api/leaves**');
  await page.route('**/api/leaves**', (r) => r.abort());
  await t('nav-calendar').click();
  await until(() => (document.querySelector('[data-testid="error-banner"]') || {}).innerText?.includes('Could not reach'));
  ok('Network failure shows banner', ((await t('error-banner').innerText().catch(() => '')) || '').includes('Could not reach the server'), await t('error-banner').innerText().catch(() => 'no banner'));
  await t('error-banner-close').click();
  ok('Banner can be closed', (await t('error-banner').count()) === 0);
  await page.unroute('**/api/leaves**');
  await t('nav-employees').click();
  await t('employee-list').waitFor();
  ok('Banner gone after navigating', (await t('error-banner').count()) === 0);

  results.push('ERRORS: ' + (errors.length ? errors.join(' | ') : 'none'));
  console.log(results.join('\n'));
  await browser.close();
})().catch((e) => { console.log(results.join('\n')); console.error('CRASH', e.message); process.exit(1); });
