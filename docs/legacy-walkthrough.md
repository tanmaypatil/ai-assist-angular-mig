# Legacy app: technical walkthrough

The legacy Leave Manager is an AngularJS 1.4.9 single-page app, built on the same stack as our real legacy apps: ui-router 0.2.18, jQuery 3.5.1, Bootstrap 3.3.7, angular-ui-bootstrap 2.5.0, angular-messages and ui-grid 3.1.1. Section 13 shows where each library is used. It is of about 1,200 lines including HTML and CSS (vendor files excluded), served as plain script tags with no build step. It talks to its own mock REST API through a relative `/api` path. This document explains how it is put together, so that whoever writes the migration guide, and whoever reviews the agent's output, knows exactly what has to survive the move to Angular 22.

## 1. Runtime architecture

```mermaid
flowchart LR
  B[Browser] -->|"/apply, /employees/E1003, ..."| S["Static server :8080<br/>tools/static-server.js<br/>(nginx on Fly.io)"]
  S -->|"files from legacy-app/<br/>unknown paths -> index.html"| B
  S -->|"/api/* forwarded,<br/>/api prefix stripped"| A["Mock API :3001<br/>api/server.js (json-server)"]
  A --> D[("api/data/legacy.json<br/>kept between restarts;<br/>POST /reset restores api/seed.json")]
```

- **Static server.** Serves the app's files, forwards `/api/*` to this app's API, and returns `index.html` for any other path, so deep links like `/employees/E1003` load.
- **Mock API.** json-server 0.17 over a JSON file. Additions in `api/server.js`: `POST /reset` restores the seed, new leave requests get the next readable ID (`L051`, `L052`, ...), `--seed` picks the sample data, and data is kept between restarts (`--fresh` or `POST /reset` restores the sample data). `GET /meta` returns the date the data was built around.
- **Sample data.** `tools/make-seed.js --today <date|today>` builds the same people and pattern of requests around any date. The committed `api/seed.json` is built around 2 March 2026 for repeatable tests; `npm run start:legacy:demo` builds data around the real date for demos.
- **Isolation.** The modern app will get its own API instance on `:3002` with its own data file, started from the same seed.

## 2. Boot sequence

1. `index.html` loads jQuery and Bootstrap's own JavaScript first (so `angular.element` is jQuery and `$('#id').modal()` works), then AngularJS, ui-router, then every app file in dependency order, and declares `ng-app="leaveApp" ng-strict-di`. Strict DI forces the array annotation style (`['$http', function ($http) {...}]`) used throughout.
2. `app.module.js` creates the `leaveApp` module and two constants: `API_BASE = '/api'` and `PAGE_SIZE = 5`.
3. `app.config.js` defines the ui-router states. URLs are hash URLs (`#/apply`). An abstract parent state `app` draws the page frame (`views/layout.html`) and has a `resolve` that waits for `UserService.ready()`, so no screen's controller runs before the current user is known. Each screen is a child state (`app.apply`, `app.approvals`, `app.employees`, `app.employee`, `app.calendar`).
4. `app.run.js` registers three global listeners: the supervisor-only route check, breadcrumb rebuilding, and leaving `/approvals` when the user switches to an employee.
5. `ShellController` (on `<body>`) fills the "Signed in as" switcher. The `app` state's layout puts `<side-nav>` and `<breadcrumbs>` around its own `<div ui-view>`, where the screens appear.

## 3. File map

| File | AngularJS construct | What it does | Angular 22 target (pattern baseline) |
| --- | --- | --- | --- |
| `js/app.module.js` | `angular.module`, `.constant` | Module, API base path, page size | `app.config.ts` providers; constants or injection tokens |
| `js/app.config.js` | `$stateProvider`, `$urlRouterProvider` (ui-router 0.2) | Abstract layout state with `resolve`, child states, hash URLs, query params declared in the state URL, state `data` (`title`, `crumbs`, `supervisorOnly`) | `provideRouter(routes, withHashLocation())`: layout route with `children`, route `data` |
| `js/app.run.js` | `.run`, `$stateChangeStart`, `$stateChangeSuccess`, `$state.go` | Role check, breadcrumbs, redirect on user switch | `CanActivate` guard; router events in a breadcrumb service |
| `js/services/leave-rules.service.js` | Factory | Working days, overlap, ISO date helpers | Plain functions in `leave.rules.ts` |
| `js/services/user.service.js` | Factory, `$rootScope`, `$broadcast`, `localStorage` | Current user (no real login), employee cache | `CurrentUserService` with a BehaviorSubject |
| `js/services/employee.service.js` | Factory, `$http` | Employee list (paged), get one, update balance | `@Injectable` service with `HttpClient` returning Observables |
| `js/services/leave.service.js` | Factory, `$http`, `$q`, `$broadcast` | All leave queries and updates | Same, plus a "leaves changed" Subject |
| `js/services/recent-actions.service.js` | Factory | Read and record the user's last 5 actions | Service with `HttpClient` |
| `js/services/http-error.interceptor.js` | `$http` interceptor (`responseError`), `$httpProvider`, `$qProvider` | App-wide error banner for any failed request; `expectedErrors` config lets a request opt out (404 for an unknown employee) | `HttpInterceptorFn` registered with `provideHttpClient(withInterceptors([...]))`; banner in a small service |
| `js/services/breadcrumb.service.js` | Factory, `$rootScope` | Build trail from route, override last label | Service fed by router events and route `data` |
| `js/filters/working-days.filter.js` | Filter | `{{ from \| workingDays:to }}` | Pure pipe calling `leave.rules.ts` |
| `js/directives/leave-status-badge.directive.js` | `.directive()` with `bindToController`, `controllerAs`, `$scope.$watch` (1.4 has no `.component()`) | Coloured status label | Component with `@Input`; the watch becomes `ngOnChanges` or a getter |
| `js/directives/pager.directive.js` | Element directive, `templateUrl`, `&` callback | Reusable pagination | Standalone component, `@Input` and `@Output` |
| `js/directives/side-nav.directive.js` | Directive with its own controller (`controllerAs: 'nav'`) | Left menu, active item, badge, collapse | Standalone component, `routerLink`, `routerLinkActive` |
| `js/directives/breadcrumbs.directive.js` | Directive, inline template | Breadcrumb trail | Standalone component |
| `js/directives/recent-actions.directive.js` | Directive with controller | Recent actions panel | Standalone component |
| `js/controllers/shell.controller.js` | Controller, `controllerAs: 'shell'` | User switcher, collapsed state | App root component |
| `js/controllers/apply.controller.js` | Controller with `$scope`, deep `$scope.$watch` | Apply form, rules, My requests, cancel | Component with a reactive form; `valueChanges` replaces the watch |
| `js/controllers/approvals.controller.js` | Controller with `controllerAs: 'vm'`, ui-grid, jQuery modal | Worklist: server-side paging, sorting and filters, bulk approval, CSV, reject dialog | Component; the grid library is decision D17 |
| `js/services/external-filter.service.js` | Factory around the ui-grid API | Turns grid sorting and column filters into query parameters | Typed service; `debounceTime` and `switchMap` replace the timer and the request counter |
| `js/services/infinite-scroll.service.js` | Factory around the ui-grid API | Loads rows page by page while scrolling | Depends on D17 |
| `js/services/grid-state.service.js` | Factory, `localStorage` | Remembers column widths, order and sorting | Depends on D17 |
| `js/services/leave-type.service.js` | Factory, `$http` | Read and save leave types | Service with `HttpClient` |
| `js/grid-templates.run.js` | `.run`, `$templateCache` | Adds roles and labels to ui-grid's select boxes and tree buttons, and to the tooltip | Not needed if the new widgets are accessible |
| `js/directives/employee-picker.directive.js` | Directive, `$uibModal`, ui-grid | Choose a colleague in a dialog | Component plus dialog |
| `js/controllers/leave-types.controller.js` | Controller, ui-grid edit and row-edit | Admin: edit leave types in the grid | Component |
| `js/controllers/organisation.controller.js` | Controller, ui-grid tree view | Admin: departments, teams, people | Component; tree is part of D17 |
| `js/controllers/employees.controller.js` | Controller with `$scope`, ui-grid | Search by ID, grid that loads while scrolling, team filter | Component |
| `js/controllers/employee-profile.controller.js` | Controller, `$stateParams` | Profile, balances, latest requests | Component reading `ActivatedRoute` |
| `js/controllers/calendar.controller.js` | Controller with `$scope` | Hand-built month grid | Component |

Directives come in the two styles AngularJS 1.4 offers: `controller` plus `controllerAs` with `bindToController` (status badge, menu, recent actions) and `link` functions with watchers (pager). Bindings are two-way `=` because one-way `<` only arrived in 1.5.

Two controller styles are mixed on purpose (`$scope` in Apply, Employees and Calendar; `controllerAs` in Approvals), because real legacy code mixes them and the migration should handle both.

## 4. Routes and URL state

| Route | Controller | Query parameters | Notes |
| --- | --- | --- | --- |
| `/` | none | none | Redirects to `/apply` |
| `/apply` | `ApplyController` | `page` | `reloadOnSearch: false` |
| `/approvals` | `ApprovalsController as vm` | `page` | `supervisorOnly: true`; employees are redirected to `/apply` |
| `/employees` | `EmployeesController` | `team` | Column filters are not in the URL |
| `/employees/:id` | `EmployeeProfileController` | none | Breadcrumb last label set after load |
| `/calendar` | `CalendarController` | `month` (`2026-03`), `team`, `highlight` (`L007`) | Defaults to the current month |
| `/admin/leave-types` | `LeaveTypesController as vm` | none | `supervisorOnly: true` |
| `/admin/organisation` | `OrganisationController as vm` | none | `supervisorOnly: true` |
| anything else | none | none | Redirects to `/apply` |

**How URL state works.** List states declare their query parameters in the state URL (`/approvals?page`) and set `reloadOnSearch: false`, so changing `?page=` does not recreate the controller. ui-router 0.2 sends no event for a query-only change, so each list controller listens for `$locationChangeSuccess`, checks that the path is still its own, and reloads its data. Every page or filter change is a new history entry, which is why Back returns to the previous page of a list. Page 1 is written as "no `page` parameter", never `?page=1`.

## 5. State and events

There is no state library. State lives in three places:

| Where | What |
| --- | --- |
| `$rootScope` | `currentUser`, `breadcrumbs`, `navCollapsed` |
| `localStorage` | `leave.currentUserId` (who you are), `leave.navCollapsed` (menu state), `leave.approvalsGrid` (column widths, order, sorting) |
| The API | Everything else, including recent actions |

Components talk through three `$rootScope` events:

| Event | Sent by | Heard by |
| --- | --- | --- |
| `user:changed` | `UserService.setCurrent` | `app.run.js` (leave `/approvals`), side nav badge, recent actions, Apply, Approvals |
| `leaves:changed` | `LeaveService.create` and `setStatus` | Side nav badge |
| `actions:changed` | `RecentActionsService.add` | Recent actions panel |

**Why plain fields "just work" here.** Every `$http` response and every `ng-click` runs inside AngularJS's digest cycle, which re-checks every binding on the page. That is why controllers can set `$scope.items = ...` inside a promise callback and the screen updates. The Angular 22 equivalent of this behaviour is zone.js plus Eager change detection (the strategy Angular called Default before v22), which is what the pattern baseline chooses. Under OnPush, the same code would leave stale screens.

## 6. Example flow: a supervisor approves a request

1. `vm.approve(leave)` sets `vm.busy` (buttons disabled).
2. `GET /api/employees/E1004` fetches the employee fresh, and the balance of that leave type is checked again. If it is shorter than `leave.days`, a message above the grid shows "Cannot approve: 2 days requested, only 1 Annual day left." (`approve-error-L022`) and nothing is changed.
3. `PATCH /api/leaves/L022 {status: 'Approved'}`; `LeaveService` broadcasts `leaves:changed` (the side nav badge refreshes).
4. `PATCH /api/employees/E1004 {balance: {...}}` with that leave type reduced by `leave.days`.
5. `POST /api/actions` records "Approved L022 for Rahul Verma" (after checking the latest action), then `actions:changed` refreshes the panel.
6. `UserService.refresh()` reloads the employee cache, then `load()` fetches the current page again.
7. If the current page is now past the last page (you approved its only row), `load()` moves to the previous page instead of showing an empty table.

## 7. API contract

The migrated app must send the same requests, because parity tests compare them.

| Purpose | Request |
| --- | --- |
| All employees (switcher, names) | `GET /api/employees` |
| Employee list, 20 at a time | `GET /api/employees?_page=2&_limit=20&_sort=id&_order=asc[&team=Platform][&id_like=][&name_like=kulkarni]` |
| One employee | `GET /api/employees/E1003` (404 for an unknown ID) |
| Update balance | `PATCH /api/employees/E1004 {balance}` |
| My requests | `GET /api/leaves?empId=E1003&_sort=createdAt,id&_order=desc,desc&_page=1&_limit=5` |
| Pending for a supervisor (newest submitted first) | `GET /api/leaves?supervisorId=E1001&status=Pending&_sort=createdAt,id&_order=desc,desc&_page=1&_limit=5`. Column filters add `id_like`, `empName_like`, `reason_like`, `type`; sorting by a column sends for example `_sort=from,id&_order=asc,asc` |
| CSV export | The same request without `_page` and `_limit` |
| Leave types | `GET /api/leaveTypes`; `PATCH /api/leaveTypes/annual {daysPerYear, carryForward, noticeDays, description}` |
| Badge count | Same filter with `_page=1&_limit=5`; count read from the `X-Total-Count` header |
| Overlap check | `GET /api/leaves?empId=E1003&status=Pending&status=Approved` |
| Profile's latest requests | `GET /api/leaves?empId=E1003&_sort=from&_order=desc&_limit=5` |
| Calendar month | `GET /api/leaves?from_lte=2026-03-31&to_gte=2026-03-01` |
| New request | `POST /api/leaves {empId, empName, supervisorId, type, from, to, days, reason, handOverTo, status: 'Pending', comment: '', createdAt}` |
| Approve, reject, cancel | `PATCH /api/leaves/L022 {status[, comment]}` |
| Recent actions | `GET /api/actions?userId=E1003&_sort=id&_order=desc&_limit=5`; `POST /api/actions {userId, type, label, url, at}` |

Totals for every paged list come from the `X-Total-Count` response header, not the body.

## 8. Business rules (`LeaveRules` and `ApplyController`)

- **Working days:** Monday to Friday between from and to, both included. No public holidays.
- **No past dates:** from must be today or later (today = the browser's local date).
- **Range:** to must be on or after from.
- **Weekdays only:** from and to must both be Monday to Friday (`LeaveRules.isWeekend`). Message: "From date and to date must be weekdays." Added 20 Dec 2026, because a weekend-only request showed 0 working days and a disabled Submit with no explanation.
- **Reason:** at least 10 characters after trimming.
- **Balance:** working days requested must not exceed the balance of that leave type minus the days already asked for in the user's *pending* requests of that type. (Approved requests are already deducted from the balance.) The form shows "Balance: 6 days, 5 already pending".
- **Overlap:** no overlap with the user's own Pending or Approved requests.
- **Approve** re-checks the balance with fresh data, then deducts the request's `days` from it; a short balance blocks the approval. **Reject** needs a non-empty comment of at most 200 characters. **Cancel** is only offered on Pending requests, and is disabled while one is in progress.
- **Managers** (employees with no supervisor, one per team) have their own requests approved automatically: the request is saved as Approved with the comment "Approved automatically (manager)" and the balance is deducted at once. It never appears in anyone's approvals.

- **Approve selected** approves one request after the other, never at the same time, so two requests of one person are each checked against the balance the previous approval left.
- **Worklist colours:** a row waiting more than 5 days is red; 3 days of leave or more is amber (`LeaveRules.isOverdue`, `isLongLeave`).
- **Leave types:** days must be a number from 0 to 60. The screen maintains reference data only; the Apply form does not use it.

All dates travel as `YYYY-MM-DD` strings. They are displayed with AngularJS's `date` filter in the explicit format `dd MMM yyyy`.

## 9. Testability hooks

- Every element a test touches has a `data-testid`. Patterns: `page-title`; `apply-*` for the form; `apply-error-past|range|weekend|reason|balance|overlap`; `my-request-L051`; `approval-row-L022`; `approve-L022`; `reject-L022`; `<pager>-prev|next|page-N|summary`; `nav-apply|employees|calendar|approvals`; `nav-approvals-badge`; `crumb-current`; `recent-action`; `calendar-day-2026-03-12`; `leave-chip-L007`.
- Every input has a real `<label>`. Errors use `role="alert"`; the success message uses `role="status"`.
- The active menu item and the last breadcrumb carry `aria-current="page"`. Calendar day cells carry `data-weekend`, and chips carry `data-status` and `data-highlighted`.
- Dropdowns use plain `<option value="E1001">` values (see 10.1).
- The error banner is `error-banner`, with `error-banner-close`.

## 10. Lessons from building it

Four problems came up while building and checking Phase 1. Each is a trap the migration, or its tests, could fall into.

1. **`ng-options` leaks AngularJS internals into the page.** It writes option values like `string:E1001`. Tests that select by value then break, and an Angular app would write different values. Both dropdowns now use plain `<option>` elements. The migration guide should say: preserve option values exactly.
2. **Dates shifted by one day.** AngularJS reads a date-only string as local midnight. Displaying it in UTC showed the previous day for anyone east of Greenwich. The fix was to format in local time. Angular's `DatePipe` has the same trap with a timezone argument, so the tests must check exact date text.
3. **Asynchronous updates.** The badge and recent actions panel update a moment after an action. A check that reads them immediately fails at random. Playwright's waiting assertions (`expect(...).toHaveText`) handle this; manual reads do not.
4. **A link to a cancelled request highlighted nothing,** because the calendar hid cancelled requests. The calendar now always shows the request a link points at. This is the kind of cross-page behaviour the `@shell` tests exist to protect.

## 11. Quirks to keep in the migration

The migration must reproduce these exactly, not fix them. They belong in the guide's screen plan under "quirks to keep".

- Approving is two separate API calls (status, then balance) with no rollback; the same applies to a manager's automatic approval (create, then balance).
- Home (`/`) and unknown URLs redirect to `/apply`.
- Approvals lists the most recently submitted request first (decided 19 Dec 2026), not the earliest leave date.
- Recent actions skip a "viewed" action only when it repeats the latest one; other repeats are recorded.
- The calendar shows Pending and Approved requests, plus the highlighted one whatever its status.
- Switching user clears the Apply form and returns My requests to page 1.
- Employee ID search trims and upper-cases the input before checking the `E` + 4 digits format.
- The supervisor role is a field on the employee record, not derived from who reports to whom. "Manager" for automatic approval means "has no supervisor".

### Decided in the code review (19 Dec 2026)

| Finding | Decision |
| --- | --- |
| Cancel could be clicked twice | Fixed: button disabled while cancelling |
| Static server answered missing files with `index.html` | Fixed: real 404 for file paths |
| Approving could make a balance negative | Fixed: approval re-checks the balance and is blocked if short |
| Supervisors' own requests could never be approved | Changed: managers' requests are approved automatically |
| Balance check ignored pending requests | Fixed: pending days of the same type are counted |
| Approve is two API calls with no rollback | Kept as a legacy quirk |
| Team list typed in two controllers | Replaced by the `TEAMS` constant when four teams were added (24 Dec) |
| Failed requests were silent, and some looked like empty lists | Added: app-wide error banner through an `$http` interceptor. "Could not reach the server..." for network failures, "The server had a problem (error 500)..." for server errors. It clears on close or on the next page. Screens still show what they had; the banner explains. |
| `$q` injected but unused in two services; `X-Total-Count` parsing copied twice | Kept as a legacy quirk (housekeeping) |

## 12. Rebuilt on the real stack (24 Dec 2026)

The app was first built on AngularJS 1.8 with ngRoute (branch `legacy-angularjs-1.8-snapshot`). It was rebuilt on the stack our real legacy apps use, so the migration rehearses what the teams will face. Stage 1 swapped the framework and router; stages 2 and 3 added angular-ui-bootstrap, angular-messages, jQuery modals and ui-grid.

What Stage 1 changed in the tests: only how screens are opened (`appUrl()` in `e2e/support/urls.ts`) and the exact `href` values in L3 (`linkHref()`). URL checks such as `toHaveURL(/\/employees\/E1004$/)` work with both URL styles.

**Lesson: hash URLs change what `page.goto()` does.** Going from `/#/apply` to `/#/approvals` is an in-page navigation, not a page load: the app keeps running and requests from the previous screen can still be in flight. Three tests (E1, R5 and the approvals parity test) had silently relied on a fresh page load. They now wait for the previous screen's data before acting, as a user would. The Angular app must keep hash URLs (`withHashLocation()`), or these URLs and bookmarks change for users.

## 13. Where each library is used

| Library feature | Where |
| --- | --- |
| ui-grid: server-side paging, sorting, column filters | Approvals (`externalFilterService`) |
| ui-grid: cell templates with buttons, links, tooltips; row and cell colours | Approvals (`views/grid/approval-*.html`) |
| ui-grid: CSV export, row selection, column resize and move, save state | Approvals |
| ui-grid: infinite scroll | Employees (`infiniteScrollService`) |
| ui-grid: edit and row-edit | Admin, Leave types |
| ui-grid: tree view | Admin, Organisation |
| ui-grid inside a modal inside a directive | Apply, "Hand over to" (`<employee-picker>`) |
| jQuery `$('#rejectModal').modal('show')` | Approvals, reject dialog |
| `data-toggle="collapse"` | Employees, Filters button |
| `uib-datepicker-popup` | Apply, From and To |
| `uib-accordion` | Calendar, team filter and legend |
| `$uibModal`, `uib-tooltip` | Employee picker; reason column |
| angular-messages | Apply (required, date, minlength) and the reject dialog |

### Traps found while building it

Each of these cost time here and will be in real apps too.

1. **A selected or tree grid draws every row twice.** The checkbox or +/- column is a separate container, so an ID or `data-testid` on the row template appears twice. Our templates set it only when `colContainer.name === 'body'`.
2. **CSV export only sees the loaded page.** With server-side paging, "export all" needs `exporterAllDataFn`, which puts every row in the grid for a moment. The page is loaded again afterwards.
3. **A grid in a modal measures its width too early.** Create it only after `$uibModalInstance.rendered`.
4. **A Bootstrap modal outlives its screen.** Pressing Back with the dialog open left the grey backdrop over the next page, because jQuery puts it on `<body>`. The controller removes it on `$destroy`. Test P3c protects this.
5. **`uib-accordion` hides scope variables.** Its content has its own scope, so `ng-model="team"` writes to a copy (use `filter.team`), and its controller is called `accordion`, so a `$scope.accordion` of yours disappears.
6. **ui-grid's row stripes beat your row colours** unless your CSS selector is more specific.
7. **Answers can arrive out of order** when a user filters quickly. The controllers number their requests and ignore old answers. In Angular, `switchMap` does this.
8. **ui-grid 3.1 is hard to use with a keyboard or screen reader:** its select boxes and tree buttons are plain `<div>`s. `js/grid-templates.run.js` adds roles and labels, which the tests also rely on.

### Tests tied to a widget

Almost all tests type dates, use labels and roles, and never look at library classes. Expect to adapt only A12 (clicks in the calendar popup, tagged `@widget`), the column drag in P12, and the double-click edit in `LeaveTypesPage.edit()`.
