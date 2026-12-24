# AngularJS to Angular 22 migration plan

> Exported from the working copy in Claude Docs. Companion files: [discovery-and-decisions.md](discovery-and-decisions.md), [flyio-deployment-and-demo.md](flyio-deployment-and-demo.md). Session-by-session record: [progress-log.md](progress-log.md).

Dec 19, 2026 · @tanmay patil

## Goal and approach

Build a small AngularJS 1.4 leave app on the same stack as our real apps (ui-router, ui-grid, ui-bootstrap, jQuery), freeze its behaviour with a Playwright suite, then rewrite it in Angular 22 from one prompt plus a written guide. The migration is done when every Playwright spec passes against the new app with zero edits to the spec files.

Why Angular 22: it is the current major. Angular moved to one major release a year after v22, so v23 is not due until June 2027. The migration targets Angular 22 but not its newest APIs. It uses patterns that have been stable for several releases and that developers already know, listed below. Newer APIs such as Signal Forms and resources can be adopted later as separate, deliberate changes.

**Pattern baseline.** The Holiday app is a simple app upgraded release by release from Angular 15 to 22, with nothing fancy. New code matches it, with one exception: no APIs Angular has deprecated, so the new app does not start life with upgrade debt. This table is also the first section of the migration guide.

| Area | Use | Avoid for now | Why |
| --- | --- | --- | --- |
| Components | Standalone components | New NgModules | Holiday may still have NgModules from v15; standalone is what the v22 CLI generates and needs less boilerplate |
| Templates | `@if`, `@for`, `@switch` | `*ngIf`, `*ngFor`, even where Holiday still uses them | The old directives are deprecated; stable replacements since v18 |
| Forms | Reactive forms (`FormGroup`, `Validators`) | Signal Forms | Matches Holiday; Signal Forms only became stable in v22 |
| Data loading | Services using `HttpClient` that return Observables | `httpResource`, `resource` | Matches Holiday; resources only became stable in v22 |
| Component state | Plain class fields, as in Holiday | Signal-based stores, `effect()` chains | Simplest option; works because of the two rows below |
| Change detection | Eager (the strategy formerly called Default), set explicitly on every component | OnPush | v22 makes OnPush the default for components without a setting; explicit Eager keeps plain fields safe (see Readability) |
| Zone | zone.js, as in Holiday | Zoneless | New v22 projects are zoneless by default; add zone.js back with `provideZoneChangeDetection()` |
| HTTP backend | Fetch, the v22 default | Nothing to change | No code impact for this app |

The approach has three ideas:

- **Tests are the contract.** The Playwright suite is written against the old app first and never changes. It sees only URLs, visible text, ARIA roles and `data-testid` attributes, never AngularJS internals.
- **One backend, isolated per app.** Both apps run the same mock REST API code and seed data, each on its own instance. Any difference a test finds is therefore a UI difference.
- **Rewrite, not hybrid.** At four screens, a one-shot rewrite is cheaper than running AngularJS and Angular side by side with ngUpgrade. For large production apps, the same harness supports a route-by-route migration instead (see Risks and tips).
- **Pre-work before any agent run.** Engineers write and approve one migration guide before the agent starts. The agent carries out a reviewed plan instead of inventing one, which is the main guard against over-optimisation.
- **A reference app sets the style.** The organisation’s existing Angular 22 Holiday application defines folder layout, naming and patterns. Migrated code must look like it belongs next to it.
- **Written for the people who support it.** Readable beats clever. A developer who did not run the migration must be able to fix a production bug in it.
- **Both apps tested in parallel, during the migration.** Every screen runs on legacy and modern in the same test run. Any mismatch is corrected before the next screen starts, not at the end.

**Success criteria**

1. All Playwright specs and parity specs green on both apps; only `baseURL` differs between runs.
2. No AngularJS dependency left; the zone setting matches the Holiday app.
3. Code uses only the pattern baseline, follows the Holiday app’s conventions and lint config, and passes the readability review in Phase 5.
4. Every file the agent wrote is listed in the guide’s screen plan; nothing extra.
5. Every correction and intentional deviation logged in `MIGRATION_NOTES.md`.

**Companion tabs.** Discovery and decisions holds the team questionnaire, the checks that reveal an app’s Angular choices, and the decision register developers confirm. Fly.io deployment and demo holds the cloud setup and the script for demonstrating the exercise to the team.

## Phases at a glance

The whole experiment takes about seven to ten working days. Phases 2 and 3 carry most of the value: they decide what correct means before the agent writes any code.

**Roadmap: tests written on the old app become the finish line for the new one.**

1. Legacy app: AngularJS 1.4.9, 6 screens plus shell, 2 isolated APIs (est. 2 to 3 days)
2. Test suite: ~43 Playwright specs on the old app, then frozen (est. 2 to 3 days)
   - Gate: suite green 3 runs in a row on legacy
3. Pre-work: one guide with rules, Holiday app style, readability rules, screen plan (est. 1 to 2 days)
4. Migrate: screen by screen, both apps tested every iteration (est. 1 to 2 days)
   - Gate: green on modern with no spec edits
5. Verify: both projects green, readable, migration report (est. half a day)
6. Demo video, recorded last

Nothing in Phase 3 or later starts until the suite is reliably green on the legacy app; the migration ends only when the same specs pass on the new app. Effort figures are estimates for one engineer using Claude Code.

## Phase 1: the legacy AngularJS app

The legacy app should look like a real 2015-era AngularJS codebase, so the migration has realistic patterns to convert. Keep it small: four screens plus a shell (left menu, breadcrumbs, recent actions, pagination), roughly 1,000 to 1,400 lines of code.

**Tech stack**

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | AngularJS 1.4.9, plain script tags, no build step | The version our real apps use |
| Routing | ui-router 0.2.18 with hash URLs (`#/apply`) | As in our real apps; the new app keeps hash URLs so bookmarks work |
| Grid | ui-grid 3.1.1 | Worklists, searches, maintenance tables and pickers in our real apps |
| Widgets | angular-ui-bootstrap 2.5.0, Bootstrap 3.3.7 JavaScript with jQuery 3.5.1, angular-messages | As in our real apps |
| Styling | Bootstrap 3 CSS | Common in legacy apps; carried over unchanged in the migration |
| Backend | json-server, one instance per app, with `seed.json`, plus a `/reset` route | Same code and seed for both apps, separate data; see Isolated backends |
| Static server | http-server on port 8080 with SPA fallback | Deep links like `/employees/E1003` must load |

### Isolated backends: one API per app

Each app gets its own copy of the mock API, started from the same seed data. A test on one app can then never change the other app’s data, so a failure always belongs to the app that failed, and both apps can be tested at the same time.

| App | App URL | Its API | Data file |
| --- | --- | --- | --- |
| Legacy | `localhost:8080` | `localhost:3001` | `api/data/legacy.json` |
| Modern | `localhost:4200` | `localhost:3002` | `api/data/modern.json` |

This belongs in Phase 1 because the legacy app is frozen after this phase. Adding a configurable API address later would mean changing legacy code in the middle of the migration.

1. **One server, two instances.** `api/server.js` takes its port and data file as arguments, for example `node api/server.js --port 3001 --db api/data/legacy.json`. On start and on `POST /reset`, it copies `seed.json` over its own data file.
2. **API address never hard-coded.** Both apps call a relative `/api` path, and the web server in front of each app forwards it to that app’s own API: a dev proxy locally, nginx on Fly.io. Endpoint paths (`/employees`, `/leaves`) stay identical, so parity tests can compare request bodies.
3. **Playwright knows both pairs.** Each project carries its app URL and its API URL; the reset fixture calls that project’s API.
4. **Within one app, tests still share its API.** For about 45 tests, `workers: 1` is enough. To go faster later, start one API instance per worker, offset by the worker index.

```ts
// playwright.config.ts (modern entries are added in Phase 4)
projects: [
  { name: 'legacy', use: { baseURL: 'http://localhost:8080', apiURL: 'http://localhost:3001' } },
  { name: 'modern', use: { baseURL: 'http://localhost:4200', apiURL: 'http://localhost:3002' } },
],
webServer: [
  { command: 'node api/server.js --port 3001 --db api/data/legacy.json', port: 3001 },
  { command: 'node api/server.js --port 3002 --db api/data/modern.json', port: 3002 },
  { command: 'npx http-server legacy-app -p 8080 --proxy http://localhost:8080?', port: 8080 },
  { command: 'npm --prefix modern-app start', port: 4200 },
],
```

**Screens**

| Screen | Route | Role | Behaviour to build |
| --- | --- | --- | --- |
| Header | all | both | User switcher (no real login): pick an employee or the supervisor; pending-approvals badge for supervisors; navigation lives in the left menu (below) |
| Apply for leave | `/apply` | employee | Type (Annual, Sick, Casual), from and to dates, reason. Validates: to on or after from, no past dates, reason of 10+ characters, enough balance, no overlap with an existing request. Shows working days (weekends excluded) live. Lists my requests below with status; pending ones can be cancelled |
| Approvals | `/approvals` | supervisor | Pending requests from direct reports only. Approve, or reject with a required comment. Approving deducts balance. Employees hitting this URL are redirected to `/apply` |
| Employee search | `/employees`, `/employees/:id` | both | Search by employee ID (format `E` + 4 digits). Shows profile, team, supervisor, balances and recent leaves. “No employee found” for unknown IDs |
| Leave calendar | `/calendar` | both | Month grid built by hand (no calendar library). Previous and next month. Leave chips coloured by status; weekends shaded; team filter; clicking a chip shows request details |

### Shared UI features (must exist, special test focus)

These five features cut across every screen, and they are where migrations most often break without anyone noticing. The legacy app must have all five, each with test IDs.

| Feature | Legacy behaviour to build | AngularJS implementation | Why it is a migration risk |
| --- | --- | --- | --- |
| Left navigation menu | Fixed sidebar: Apply, Employees, Calendar, plus Approvals with the pending badge for supervisors. Active item marked `aria-current="page"`, also on child routes (`/employees/E1003` keeps Employees active). Collapse toggle; collapsed state survives reload | `<side-nav>` directive; active state from `$location.path()` | Active-state rules and persisted state are easy to lose when moving to `routerLinkActive` |
| Breadcrumbs | On every page, built from the route, for example Home › Employees › Priya Sharma (E1003). All but the last are links; the last has `aria-current="page"`; wrapped in `nav aria-label="Breadcrumb"` | Crumb data on each `$routeProvider` route, rebuilt on `$routeChangeSuccess` | Crumbs that need loaded data (a name) often show the raw ID, or nothing, after a port |
| Pagination | Approvals, My requests and an employee list: 5 rows per page, Previous, Next and page numbers, “Showing 6–10 of 23”. Page kept in the URL (`?page=2`) so deep links, refresh and Back work. Changing a filter returns to page 1. Paged on the server through json-server’s page parameters | Reusable `<pager>` directive bound to the controller | Off-by-one errors, URL sync and the emptied-last-page case are common regressions |
| Hyperlinks between pages | Employee name in an approval row opens `/employees/E1003`; a leave in an employee profile opens `/calendar?month=2026-03&highlight=L007`; a row in My requests opens its calendar month. Every link is a real `<a href>`, so open-in-new-tab and copy-link work | `ng-href` with IDs in the URL | Ports often turn links into click handlers, which breaks new tabs, copied links and Back |
| Recent actions (last 5) | Sidebar panel with the current user’s last 5 actions (applied, cancelled, approved, rejected, viewed employee), newest first. A sixth action drops the oldest. Each entry links to its target. Stored per user in an `actions` collection in the API, so it survives reload and resets with test data | `RecentActionsService` plus `$rootScope.$broadcast` on each action | Ordering, the cap of 5 and per-user scoping are easy to get subtly wrong |

The employee search screen gains a paged list of all employees under the search box. Seed data must be large enough that every paged list has at least three pages.

**AngularJS patterns to include on purpose.** Each one is something the migration guide must map:

- Controllers using `$scope`, plus one using `controllerAs`
- A `LeaveService` factory over `$http` that returns `$q` promises
- A `$scope.$watch` that recomputes working days
- A custom element directive (`<leave-status-badge>`) and a custom filter (`workingDays`)
- `ng-repeat`, `ng-if`, `ng-show`, `ng-class`, `ng-model` with form validation
- A route `resolve` and a role check in `$routeChangeStart`
- `$rootScope` holding the current user, broadcast on change

**Data model**

- `employees`: `id` (E1001), `name`, `team`, `supervisorId`, `balance` { annual, sick, casual }
- `leaves`: `id`, `empId`, `type`, `from`, `to`, `days`, `reason`, `status` (Pending, Approved, Rejected, Cancelled), `comment`, `createdAt`
- Seed: two supervisors, 14 reports in two teams, about 40 leaves from February to April 2026, plus an empty actions collection. Fixed dates keep tests deterministic.

**Testability rules for the legacy code** (these make Phase 2 and Phase 4 work):

1. Every interactive element and every asserted value gets a `data-testid` (for example `apply-submit`, `approval-row-L007`, `calendar-day-2026-03-12`).
2. Every input has a real `<label>`; error messages use `role="alert"`.
3. Dates display in one explicit format (`dd MMM yyyy`), never the locale default.

**Repo layout**

```
leave-migration/
  api/            seed.json, server.js (port and data file as arguments, plus /reset), data/
  legacy-app/     AngularJS app (Phase 1)
  modern-app/     Angular 22 app (Phase 4)
  e2e/            Playwright suite, shared by both apps (Phase 2)
  docs/           MIGRATION_GUIDE.md, MIGRATION_PROMPT.md, MIGRATION_NOTES.md
```

You can have Claude Code generate the legacy app from this section: paste the screens table, patterns list and testability rules as the prompt, and tell it to use AngularJS 1.4 idioms only.

## Phase 2: Playwright suite against the old app

The suite is written and stabilised against the legacy app before any Angular 22 code exists. After this phase, spec files are frozen; only page objects may change, and only with a logged reason.

**Design rules**

1. **Framework-agnostic locators only.** Use `getByTestId`, `getByRole` and `getByLabel`. Never select on `ng-*` attributes, `.ng-invalid` classes or Angular component tags.
2. **One suite, two targets.** `playwright.config.ts` defines two projects, `legacy` (baseURL `http://localhost:8080`) and `modern` (`http://localhost:4200`). A `webServer` entry starts each app with its own API instance (see Phase 1).
3. **Deterministic data.** A fixture calls `POST /reset` on that project’s API before every test.
4. **Deterministic time.** `page.clock.install({ time })` in the fixture, starting at 2 March 2026, 9 am, and `TZ=Asia/Kolkata` in the config, so “today”, past-date validation and the calendar month never drift.
5. **Page objects per screen** (`ApplyPage`, `ApprovalsPage`, `EmployeeSearchPage`, `CalendarPage`, `Header`). If the new app’s DOM must differ, only a page object changes, never a spec.
6. **Assert behaviour and contract.** Besides visible results, a few specs assert the API request body with `page.waitForRequest`, so the new app must send the same payloads.
7. **Structure snapshots, not pixels.** Use `toMatchAriaSnapshot` for the calendar and approval list. Screenshot comparison is optional and only worth it if you want pixel parity.

**How to generate the specs.** Playwright 1.56+ ships three test agents: planner, generator and healer. Run `npx playwright init-agents --loop=claude`, let the planner explore the legacy app and write a Markdown plan, review the plan against the inventory below, then let the generator write specs. Use the healer only to fix locators; it must never rewrite assertions.

**Test inventory** (screens, 22 specs)

| ID | Screen | Scenario |
| --- | --- | --- |
| A1 | Apply | Valid request submits and appears as Pending in my requests |
| A2 | Apply | To-date before from-date shows an error and disables submit |
| A3 | Apply | Fri to Mon request counts 2 working days |
| A4 | Apply | Request above balance is blocked with a message |
| A5 | Apply | Overlapping request is rejected |
| A6 | Apply | Reason under 10 characters is rejected |
| A7 | Apply | Cancelling a pending request sets it to Cancelled |
| P1 | Approvals | Supervisor sees only direct reports’ pending requests |
| P2 | Approvals | Approve sets Approved and deducts balance (checked on Employee search) |
| P3 | Approvals | Reject without a comment is blocked; with a comment it succeeds |
| P4 | Approvals | Employee opening `/approvals` is redirected to `/apply` |
| P5 | Approvals | Header badge count drops after an approval |
| S1 | Search | Valid ID shows profile, supervisor and balances |
| S2 | Search | Unknown ID shows “No employee found” |
| S3 | Search | Malformed ID shows a format error |
| S4 | Search | Deep link `/employees/E1003` loads directly |
| C1 | Calendar | March 2026 shows seeded leaves with status colours |
| C2 | Calendar | Next and previous month navigation |
| C3 | Calendar | Team filter hides the other team’s leaves |
| C4 | Calendar | Clicking a chip opens request details |
| X1 | Cross-cutting | Switching user changes nav links and data |
| X2 | Cross-cutting | Browser back, forward and refresh keep the route |

**Shared UI feature tests** (special focus, tagged `@shell`, about 21 specs)

Each feature gets edge cases, not just the happy path, because these are the regressions a quick manual check misses.

| ID | Feature | Scenario |
| --- | --- | --- |
| PG1 | Pagination | Approvals shows 5 rows and “Showing 1–5 of N”; Previous disabled on page 1, Next disabled on the last page |
| PG2 | Pagination | Opening `/approvals?page=2` directly shows page 2; Back returns to page 1 |
| PG3 | Pagination | Approving the only row on the last page moves to the previous page, not an empty one |
| PG4 | Pagination | Changing the team filter or search returns to page 1 |
| PG5 | Pagination | The API request carries the same page parameters on both apps |
| L1 | Hyperlinks | Employee name in an approval row opens that employee’s profile |
| L2 | Hyperlinks | A leave in a profile opens the calendar on its month with the chip highlighted |
| L3 | Hyperlinks | Every cross-page link is an `<a>` with the expected `href`, so it opens in a new tab |
| L4 | Hyperlinks | Profile opened from approvals page 2; Back returns to page 2 |
| N1 | Left menu | Employee sees Apply, Employees, Calendar; supervisor also sees Approvals with badge |
| N2 | Left menu | Active item has `aria-current="page"`, including on deep links and child routes |
| N3 | Left menu | Collapsed state survives a page reload |
| N4 | Left menu | Keyboard: Tab reaches every item, Enter navigates |
| B1 | Breadcrumbs | Each page shows the correct trail; the last crumb is not a link |
| B2 | Breadcrumbs | Profile trail shows the employee’s name, not just the ID |
| B3 | Breadcrumbs | Clicking a crumb goes up a level; trail is correct after browser Back |
| R1 | Recent actions | Apply, approve and view an employee: panel lists them newest first |
| R2 | Recent actions | A sixth action removes the oldest; never more than 5 shown |
| R3 | Recent actions | Clicking an entry reopens its target |
| R4 | Recent actions | Switching user shows only that user’s actions |
| R5 | Recent actions | Panel is unchanged after a reload |

**Exit gate:** all specs pass three runs in a row on `legacy` (`--repeat-each=3`), with traces on for failures. Tag the five fastest as `@smoke` for quick loops during migration.

**Tag by screen.** Tag every spec `@search`, `@apply`, `@approvals`, `@calendar` or `@shell`. Phase 4 then runs one screen on both apps with a single `--grep`.

**Parity specs** (`e2e/parity/`, one per screen). Functional specs check what each app does; parity specs check that the two apps do the same thing. Each one opens the same flow in two browser contexts, one per app, resets both apps’ APIs first, and compares:

- the ARIA snapshot of the screen
- the request bodies sent to the API
- the text of key `data-testid` elements (balances, day counts, messages)

Prove the parity specs before migration by pointing both sides at the legacy app. They must pass that way, or they are flaky and will send the agent chasing false mismatches.

## Phase 3: pre-work before the agent runs

**The guide is written: `docs/MIGRATION_GUIDE.md` (25 Dec 2026). It replaces the hard rules, concept map, conventions, screen plan, triage table and prompt in this plan, which describe the earlier, simpler app.**

Pre-work produces one document, `docs/MIGRATION_GUIDE.md`, written by engineers and approved by the tech lead before Phase 4 starts. Engineers decide what the migrated code should be; the agent carries out that decision rather than optimising on its own.

| Guide section | Written by | Purpose |
| --- | --- | --- |
| Hard rules | Tech lead | What the agent must and must not do |
| Concept map and file map | Tech lead | AngularJS construct to Angular 22 construct; legacy file to new file |
| Conventions | Holiday app’s lead developer | How Angular 22 code looks in this organisation |
| Readability | Team that will support the app | What “supportable” means, as checkable rules |
| Screen plan | Tech lead | One table: order, tests, target files and key decisions per screen |
| Failure triage | Tech lead | Which test failures the agent may fix and which stop the run |

One guide keeps every rule in one place for both the agent and reviewers. Aim for four to five pages; longer and the agent starts skimming.

**Decisions section.** Before writing the rest of the guide, run the discovery step in Discovery and decisions. The agent fills a register of every Angular choice (change detection, state, forms and more) from the team’s answers and the Holiday app’s code. Developers keep or change each row, and the approved register becomes the guide’s Decisions section.

**Hard rules**

1. Preserve every route URL, `data-testid`, label text, visible message, ARIA role and API request body exactly.
2. No behaviour changes, redesigns or bug fixes. A suspected bug goes in `MIGRATION_NOTES.md` and stays as it is.
3. Follow the guide’s Conventions section for structure, naming and patterns. Where it is silent, choose the simplest option.
4. Write only the files the screen plan lists. No new abstractions, shared utilities, libraries or performance work unless the guide names them.
5. Standalone components only, bootstrapped with `bootstrapApplication`; no NgModules.
6. Use only the patterns in the baseline table. No Signal Forms, `httpResource` or `resource`. When unsure, pick the older, more widely known option.
7. Keep the Bootstrap 3 stylesheet as is. Styling upgrades are a separate, later change.
8. TypeScript strict mode, with `Employee` and `LeaveRequest` interfaces.
9. Done means: `ng build` clean, lint clean with the Holiday app’s lint config, and every functional and parity test for the screen green on both apps, with no test edits.

**Concept map**

| AngularJS 1.4 | Angular 22 (baseline patterns only) |
| --- | --- |
| `angular.module`, `.config`, `.run` | `bootstrapApplication` with providers in `app.config.ts` |
| Controller + `$scope` / `controllerAs` | Standalone component class; `plain fields for` local state |
| `$scope.$watch` | A getter for derived values; `valueChanges` on the form |
| Factory or service with `$http` and `$q` | `@Injectable({ providedIn: 'root' })` using `inject(HttpClient)`; methods return Observables, read with the `async` pipe |
| `ngRoute` `$routeProvider` | `provideRouter(routes)` with `loadComponent` per screen |
| Route `resolve` | Resolver function, or load inside the component |
| `$routeChangeStart` role check | Functional `CanActivateFn` guard |
| `$routeParams`, `$location.search()` | `ActivatedRoute` `paramMap` and `queryParamMap` |
| `ng-model` + form validation | Reactive forms with `FormGroup` and `Validators` |
| Element directive (`<leave-status-badge>`, `<pager>`, `<side-nav>`) | Standalone component, same selector, `@Input` / `@Output` as the Holiday app does |
| Filter (`workingDays`) | Pure pipe, or a plain function in `*.rules.ts` |
| `ng-repeat` / `ng-if` / `ng-switch` | `@for (…; track item.id)` / `@if` / `@switch` |
| `ng-show`, `ng-class`, `ng-href` | `[hidden]` or `@if`; `[class.x]`; `routerLink` |
| `$rootScope` current user + `$broadcast` | `CurrentUserService` `exposing the current user as a BehaviorSubject` |
| `$location` | `Router` and `ActivatedRoute` |
| AngularJS `date` filter | `DatePipe` with the explicit `dd MMM yyyy` format |

**File map.** One row per legacy file and its new home, for example `js/controllers/apply.controller.js` to `src/app/apply/apply.component.ts`. Generate this table from the legacy repo once Phase 1 is done; it lets you check the agent missed nothing.

**Give the agent current Angular knowledge.** Model training data may lag Angular 22. Configure the Angular CLI MCP server (`npx -y @angular/cli mcp`) in Claude Code. It exposes build, dev server, best-practice and modernisation tools, so the agent checks Angular 22 APIs against current docs instead of memory.

### Conventions from the Holiday app

The existing Angular 22 Holiday application is the model for what good looks like. Its lead developer writes its patterns into the guide’s Conventions section, and its tooling configs are copied as they are. It lives in holiday-app/ in the repository: a simple app upgraded release by release from Angular 15 to 22, with NgModules, reactive forms, Observables, zone.js and Eager change detection. Copy its style, except for APIs Angular has deprecated.

| Area | Capture from the Holiday app |
| --- | --- |
| Folder layout | Feature folders, where models, services and guards live |
| Naming | File suffixes, selector prefix, class and method naming |
| State | Signals in components vs a store service; when each is used |
| Data access | One service per resource; `HttpClient` vs `httpResource`; error handling |
| Forms | Signal Forms or reactive forms, validation message pattern |
| Routing | Route file shape, lazy loading, functional guards |
| Tooling | `eslint`, `prettier`, `tsconfig.json` and `angular.json` budgets, copied verbatim |

Also pick three real Holiday files as exemplars (one component, one service, one form) and name them in the prompt. Agents copy examples more faithfully than they follow prose rules.

### Readability standard

The people who support this in production did not write it, so the guide’s Readability section turns “readable” into checkable rules:

- One component per legacy screen. Components under about 200 lines, templates under about 100.
- Keep the domain words developers already know from the legacy code and database: `LeaveRequest`, `workingDays`, `approve()`.
- Business rules (overlap, balance, working days) live as plain named functions in a `*.rules.ts` file per feature, each with a one-line comment naming its legacy source, for example `// from apply.controller.js: overlap check`.
- No generic base classes, custom RxJS operators or clever helpers. Two duplicated lines beat a shared abstraction nobody can find.
- Explicit types on public members; no `any`.
- Lint enforces it: cyclomatic complexity of 10 or less, maximum function length, no `any`.

**One trap to know: OnPush.** Every component sets `changeDetection: ChangeDetectionStrategy.Eager` explicitly, because Angular 22 otherwise applies OnPush. Under OnPush, setting a plain field inside an HTTP callback does not refresh the screen, and the bug only shows at runtime. A lint rule or a review checklist item should flag any component without an explicit setting.

### Screen plan

A single table in the guide, not a document per screen. The agent may draft it from the legacy code; the tech lead approves it. It limits the agent to how to write the code, not what to build.

| Order | Screen | Tests | Target files | Key decisions |
| --- | --- | --- | --- | --- |
| 0 | Shell: left menu, breadcrumbs, recent actions, pager | `@shell` N, B, R tests; PG and L tests rerun as each screen lands | `shell/side-nav.component.*`, `shell/breadcrumbs.component.*`, `shell/recent-actions.*`, `shared/pager.component.*` | Active item via `routerLinkActive`; crumbs from route `data` plus resolved names; actions in a signal-based service; page number from query params |
| 1 | Employee search | `@search`, S1-S4 | `employees/search.component.*`, `employee.service.ts` | Route param `from ActivatedRoute`; paged employee list uses the shared pager |
| 2 | Apply for leave | `@apply`, A1-A7 | `leave/apply.component.*`, `leave.rules.ts` | `$watch` on dates becomes `computed` working days; reactive form |
| 3 | Approvals | `@approvals`, P1-P5 | `leave/approvals.component.*`, `supervisor.guard.ts` | Role check becomes functional guard; reject comment required |
| 4 | Leave calendar | `@calendar`, C1-C4 | `calendar/calendar.component.*` | Month grid kept hand-built; `month` and `highlight` query params |

Below the table, list legacy quirks to keep and anything out of scope (styling, message wording, new validation).

### Failure triage table

The guide ends with this table. The agent uses it to decide whether it may fix something or must stop.

| Legacy | Modern | Meaning | Action |
| --- | --- | --- | --- |
| Pass | Pass | Parity | Move on, once the parity spec also passes |
| Pass | Fail | Migration defect | Agent fixes the modern code, never the test |
| Fail | Fail | Test or environment problem (data reset, clock, server down) | Stop; an engineer fixes the harness |
| Fail | Pass | Legacy environment broken, or test relies on new behaviour | Stop; an engineer investigates |

## Phase 4: migrate with both apps under test

One prompt drives the whole migration, but it works screen by screen, and both apps stay under test the whole time. Legacy runs on port 8080 with its API on 3001; modern runs on 4200 with its API on 3002. Every test run covers both projects plus the parity spec, so a mismatch shows up in the iteration that caused it.

**The loop for each screen**

1. Agent restates the screen’s row of the screen plan (target files, key decisions) and waits for an OK.
2. Agent writes only the files the screen plan lists.
3. `ng build`, `ng lint`, then `npx playwright test --grep @<screen>`, which runs the screen’s specs on legacy and modern plus its parity spec.
4. Agent sorts every failure with the triage table. It fixes modern code only for “legacy pass, modern fail”; anything else stops the run.
5. Each fix is logged in `MIGRATION_NOTES.md`: spec, symptom, cause, fix.
6. Three failed attempts on the same spec stops the run for an engineer.
7. When green, the agent summarises the diff, the screen is committed on its own, and an engineer reviews it before the next screen.

**Feed corrections back.** After each screen, read the notes. A correction that will recur (for example, the date format or the guard pattern) goes into the concept map before the next screen. Later screens then need fewer fixes; that falling count is your evidence the method works.

Run this prompt in Claude Code from the repo root, with the Angular CLI MCP server and Playwright configured:

```markdown
Migrate the AngularJS 1.4 app in ./legacy-app to Angular 22 in ./modern-app, one screen at a time.

Read before writing any code:
1. docs/MIGRATION_GUIDE.md, all of it: hard rules, concept and file maps, conventions,
   readability rules, screen plan, failure triage. Follow it exactly.
2. Reference files from the Holiday app: <component>, <service>, <form>. Match their style.
3. ./e2e: functional tests, parity tests and page objects. Read-only.

Work through the screens in the order of the screen plan.

For each screen:
1. Restate its row of the screen plan (target files, key decisions) in five lines. Wait for my OK.
2. Write only the files the screen plan lists.
3. Run `ng build`, `ng lint`, then `npx playwright test --grep @<screen>`. This runs legacy and modern, plus the parity test.
4. Classify every failure with the triage table. Fix modern code only for "legacy pass, modern fail". For any other result, stop and report.
5. Log every fix in docs/MIGRATION_NOTES.md: test, symptom, cause, fix.
6. After three failed attempts on the same test, stop and report.
7. When everything is green, summarise the diff and stop for review.

Never edit ./e2e, ./legacy-app or ./api. Never add files, libraries or abstractions the guide does not list.
Use only the patterns in the guide's baseline table. Use the angular-cli MCP tools to check APIs before using them.
```

Why this shape works:

- **Checkpoints, not autonomy.** The agent stops after restating the screen plan and after each green screen. That costs a few minutes of review per screen and catches drift while it is small.
- **Search first** because it is read-only and exercises the service, routing and deep links before forms.
- **Frozen specs and the triage table** stop the agent from “passing” by weakening tests or patching around a broken harness.

Record interventions, fix attempts per screen and time taken. These numbers, not the demo, are what you take back to the organisation.

## Phase 5: verify, compare and measure

The migration passes when the same suite is green on both projects and a human review finds no rule broken. Then capture what it took, so the result can inform a real migration decision.

**Verification steps**

1. `git diff --stat e2e/specs` shows no changes. Review any page-object diff line by line.
2. `npx playwright test` runs both projects; compare the HTML reports side by side.
3. Grep the new app for `angular.`, `$scope`, `zone.js` and `NgModule`; expect zero hits.
4. Code review against the guide: signals used for state, guard is functional, no logic copied as dead AngularJS-style code.
5. Click through all four screens manually for anything the tests do not cover (layout, focus, keyboard).

**Readability review.** Give a developer who was not involved one screen of the new app and a small planted bug (for example, a weekend counted as a working day). They should find and fix it in about 30 minutes using only the code and the guide. If they cannot, the readability rules need tightening before the method is used on a real app.

**What to measure**

| Measure | How |
| --- | --- |
| Specs passing, legacy vs modern | Playwright report |
| Human interventions during Phase 4 | Count every message you sent after the first prompt |
| Wall-clock time for Phase 4 | Start and end time |
| Production bundle size | `ng build` output vs legacy script total |
| Lines of code | `cloc legacy-app/js modern-app/src` |
| Items in MIGRATION\_NOTES.md | Count and classify |

Write these up as a one-page migration report. It becomes the evidence when you pitch the pattern to teams with real AngularJS apps.

## Phase 6: record the demo video (last step)

The final step is a 12 to 15 minute recorded walkthrough, in your own voice, of the real runs on Fly.io. It is for colleagues who cannot reach Fly.io from the corporate network. Record it only after Phase 5, so the results chapter has real numbers. Chapters, tools and recording tips are in Fly.io deployment and demo, Step 6.

## Sharing with the team

Colleagues on the corporate network cannot reach Fly.io, and may not be able to open links to this doc either. So everything shared with them is a file or a tool they already use, and the live demo becomes a pre-recorded video.

| What | Format for colleagues | Shared through |
| --- | --- | --- |
| This plan | PDF or Word, exported from this doc | Email, Teams or SharePoint |
| Team questionnaire | Copied into an internal form (for example Microsoft Forms) | Link sent before the session |
| Decision register | Excel sheet with a Keep / Change column | SharePoint, so developers edit one copy |
| Demo | MP4 video with chapters (see the Fly.io tab, Step 6) | Teams or Stream, or played live in the session |
| Code | Only if policy allows: repo link or zip | Ask first; otherwise show it in the video |

**Keep the boundary clean.** The exercise uses only the sample leave app and a hypothetical Holiday app. No employer code or data goes into Fly.io, GitHub or any AI tool outside approved systems. Check internal policy before sharing material produced with external tools.

**Session outline (60 minutes)**

1. Two days before: send the plan PDF and the questionnaire form as pre-reading.
2. 5 min: the problem, and why one-shot with checkpoints rather than a long hybrid migration.
3. 15 min: the video.
4. 15 min: walk through the decision register; agree who reviews which rows.
5. 15 min: questions, then fill in the questionnaire together where answers are still missing.
6. 10 min: the ask: questionnaire answers and register decisions by a set date, and volunteers for a pilot on a real module.

After the session, collect the answers into the guide and run the discovery prompt. A follow-up review of the register closes the loop.

## Risks and tips

| Risk | What goes wrong | Mitigation |
| --- | --- | --- |
| Tests coupled to AngularJS | Specs select `.ng-invalid` or library classes such as `.ui-grid-row` and fail on the new app for no real reason | `data-testid`, label and role locators only; URLs built in one place (`appUrl()`) |
| Date and timezone drift | “Today” or the calendar month changes between runs or machines | Fixed clock, fixed `TZ`, explicit date format in both apps |
| Agent “improves” the app | New layout, renamed labels, fixed bugs; tests fail or behaviour silently changes | Hard rule 2, frozen specs, review the diff |
| Agent weakens tests | Edits specs or page objects to go green | Specs read-only in the prompt; `git diff e2e` in review |
| Stale Angular knowledge | Agent writes deprecated patterns, or reaches for newest APIs the baseline excludes | Angular CLI MCP server; baseline table and concept map name the allowed APIs |
| Flaky suite | Migration failures you cannot trust | Three green repeats on legacy before Phase 4 |

**Scaling to a real application.** For a large AngularJS app, a one-shot rewrite is too big. Keep the same harness, but migrate route by route: serve migrated routes from the Angular app behind the same domain (a reverse proxy or ngUpgrade hybrid) and switch each route over once its specs pass. The guide and prompt stay the same; the prompt’s scope shrinks to one route.

## Deliverables checklist

- [ ] `api/` mock backend: seed, `/reset`, one instance per app
- [ ] `legacy-app/` AngularJS 1.4 app: six screens, left menu, breadcrumbs, pagination, cross-page links, recent actions; testability rules applied
- [ ] `e2e/` Playwright suite, \~43 tests tagged by screen and `@shell`, green three times on `legacy`
- [ ] `e2e/parity/` parity tests, proven legacy-against-legacy
- [ ] `docs/MIGRATION_GUIDE.md`: rules, maps, conventions, readability, screen plan, triage table; approved by the tech lead
- [ ] Three exemplar files and lint configs from the Holiday app
- [ ] `docs/MIGRATION_PROMPT.md` (the prompt in Phase 4)
- [ ] `modern-app/` Angular 22 app, green on both projects with no test edits, one commit per screen
- [ ] `docs/MIGRATION_NOTES.md`, readability review result and a one-page migration report
- [ ] Demo video (MP4 with chapters), recorded last

## Sources

- [What’s new in Angular 22.0 (Ninja Squad)](https://blog.ninja-squad.com/2026/06/03/what-is-new-angular-22.0)
- [Angular new release cycle explained (angular.love)](https://angular.love/angular-new-release-cycle-release-schedule-change-explained)
- [Angular CLI MCP server (angular.dev)](https://angular.dev/ai/mcp)
- [Playwright Test Agents (playwright.dev)](https://playwright.dev/docs/test-agents)
