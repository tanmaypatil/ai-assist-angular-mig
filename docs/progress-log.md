# Progress log

One entry per working session, newest first. Each entry records what was done, what was decided and why, and what comes next.

---

## Session 4: Friday 25 December 2026

- **Decided:** D16 Angular Router with hash URLs; D17 AG Grid Community plus the CDK tree; D18 keep Bootstrap 3 CSS with CDK widgets; D19 no jQuery.
- **Trial (throwaway, not in the repo):** AG Grid 37, CDK dialog and tree, and Angular Material's date picker on Angular 22.3, checked with 15 of our own tests. 14 passed; O3 needs the profile page, which the trial did not have.
- **Tests improved because of the trial:** the test clock now runs instead of standing still (a frozen clock stops RxJS `debounceTime`); A12 finds calendar days in both date pickers; parity compares grids by their rows. 84 functional and 7 parity tests, all passed twice.
- **`docs/MIGRATION_GUIDE.md` written.** Version 2: filters stay in the column headings (Tanmay accepted only the date popup as a visible difference), and a save is never cut off when the user leaves the screen.

### The migration (Phase 4)

- **Decided:** run all steps without a check-in after each; NgModules (D1); only the date popup may look different.
- **Result:** every screen migrated. The code compiled on its first build. The 84 tests passed on their first full run; 2 of 7 parity tests failed and found 2 real differences. Comparing screenshots found 6 more, including a lost "select all" box.
- **Tests added:** P9c (select all) and P9d (an approval finishes when the user leaves halfway). Now 86.
- Details, fixes and choices: [MIGRATION_NOTES.md](MIGRATION_NOTES.md).

### No lost functionality (morning of 25 Dec)

- **Decided by Tanmay:** users must not lose any functionality, however small. Shift + click, saved columns and the popup's buttons had to come back.
- An audit of ui-grid and ui-bootstrap found 8 missing behaviours in total. Each got a test that passed on the legacy app and failed on the new one, then the fix. Now 94 tests.
- **Lesson:** list what the old libraries give for free before migrating. New rows in the guide's traps table.

### Next

1. Tanmay reviews the new app and the notes, and finishes reading the guide.
2. Phase 5: questionnaire answers, measures, comparison. Then Fly.io, and the video last.

---

## Session 3: 23 and 24 December 2026

**Outcome:** team checklist written; the legacy app now runs on the real stack with ui-grid, ui-bootstrap and jQuery; all tests green.

### Decisions

- **D15 subscription cleanup: Change** to `takeUntilDestroyed()` or the `async` pipe (Tanmay, 23 Dec).
- **Team checklist** written (Team checklist tab, `docs/team-checklist.md`) and checked against angular.dev's migrations page: added class bindings, `@Injectable` over the new `@Service`, no unused imports, and which open decisions have an official automated migration.
- **Rebuild the legacy app on the real stack** (24 Dec): AngularJS 1.4.9, ui-router 0.2.18 with hash URLs, Bootstrap 3.3.7 with its jQuery plugins, jQuery 3.5.1, angular-ui-bootstrap 2.5.0, angular-messages, ui-grid 3.1.1. Replace the old app (kept on branch `legacy-angularjs-1.8-snapshot`), use the proposed screen map, build in three stages with check-ins.

### Stage 1 done

- Framework and router swapped: abstract `app` layout state plus child states, `$stateChangeStart` role check, `.component()` rewritten as a 1.4 directive, `'<'` bindings as `'='`, `$qProvider` setting removed (not in 1.4).
- Tests: screens opened through `appUrl()`; L3 hrefs through `linkHref()`. 300 of 300 passed (56 functional and 4 parity tests, 5 runs each).
- **Lesson:** with hash URLs, `page.goto()` between screens is an in-page navigation, not a reload. Three tests relied on a fresh load and now wait for the previous screen's data.

### Stages 2 and 3 done

- **ui-grid:** Approvals worklist (server-side paging, sorting, filters, bulk approval, colours, tooltips, CSV, saved columns), Employees (infinite scroll), Leave types (edit, save per row), Organisation (tree), employee picker (grid in a modal in a directive).
- **Widgets:** jQuery reject modal, `data-toggle` collapse, `uib-datepicker-popup`, `uib-accordion`, `uib-tooltip`, angular-messages.
- **Data:** 48 employees in 6 teams, 3 leave types; data files from older versions are replaced automatically.
- **Tests:** 84 functional and 5 parity, all passed twice in a row. S5 and PG4 changed because the employee list now scrolls instead of paging. The Phase 1 smoke check was removed: the suite covers it.
- Eight traps worth telling the teams: walkthrough, section 13.

### Next

1. Tanmay decides D16 (router), D17 (grid), D18 (Bootstrap widgets) and D19 (jQuery), and answers the questionnaire.
2. Phase 3: write `MIGRATION_GUIDE.md` and the prompt for this stack.

---

## Session 2: Sunday 20 December 2026

**Outcome:** reviews finished, a real Holiday app to copy style from, tests rewritten for readability, and the first bug fixed the test-first way, by Tanmay himself.

### Done

- **Code review stops 6 and 7** (filters and events; the digest cycle). Hard-rule ideas for the guide: route `data.title`; rules only in `leave.rules.ts`; every `subscribe()` with `takeUntilDestroyed()` or `async`; template expressions never change data; remove `$apply`/`$timeout`.
- **Holiday app built** (`holiday-app/`, Angular 22.3): NgModules, zone.js, Eager change detection, class interceptor and guard, constructor injection, `@if`/`@for`. This is the style reference for the migration. `tools/discover-angular.sh` reports its choices.
- **Interactive review of the Playwright tests**, then a readability rewrite: named fixtures (no `void api;`), `runTheTest` instead of `use`, Java-style explanation at the top of `fixtures.ts`, `expect.poll` instead of one-shot reads, server checks with messages, readable parity file. The rewrite exposed real races (P6, PG3), now fixed.
- **Readability rule added to the plan:** "No tricks": readable over clever, because production debugging matters more.

### Bug fixed: weekend dates gave no explanation

- **Symptom:** From Sat 16 Jan 2027 to Sun 17 Jan 2027 showed "Working days: 0" and a disabled Submit, but no message.
- **Decision (Tanmay):** from and to must both be weekdays. Message: "From date and to date must be weekdays."
- **How:** failing tests first (A9, A9b, both failed as expected), then the fix: `LeaveRules.isWeekend`, a rule in `ApplyController.validate()`, and `apply-error-weekend` in `apply.html`. All 56 tests pass. Commit `c559655`.
- **For the migration:** this rule must move to `leave.rules.ts` with the others; A9 and A9b will check it on the Angular app.

### Small tidy-ups left over (follow-up commit)

- A9 name "can not" → "cannot", plus a one-line comment on its dates; A8 missing `;`; indentation of A9/A9b; a missing space in `leave-rules.service.js`.

### Next session

1. Tidy-up commit (above).
2. Tanmay answers the team questionnaire (Discovery and decisions, Part 1).
3. Phase 3: fill the decision register, write `MIGRATION_GUIDE.md` and the migration prompt.

---

## Session 1: Saturday 19 December 2026

**Outcome:** from idea to a tested legacy app in one day. Plan written, Phase 1 and Phase 2 done, code review stops 1 to 5 covered.

### Plan

The working copy lives in Claude Docs and is exported to this folder: [migration-plan.md](migration-plan.md), [discovery-and-decisions.md](discovery-and-decisions.md), [flyio-deployment-and-demo.md](flyio-deployment-and-demo.md).

- Six phases, tests first: legacy app, Playwright suite, pre-work, migration, verification, demo video (last).
- Each app gets its own API instance from the same seed data; parity tests compare the two apps.
- Migration from one prompt, screen by screen, with checkpoints; tests run on both apps during the migration, and only "legacy passes, modern fails" may be fixed by the agent.
- Pre-work is **one migration guide**: hard rules, concept and file maps, conventions from the Holiday app, readability rules, screen plan, failure triage.
- **Safe and simple Angular 22:** copy the Holiday app (an app upgraded from Angular 15 to 22), avoid the newest APIs (Signal Forms, resources), no deprecated syntax. Default change detection set explicitly, zone.js, reactive forms, HttpClient with Observables.
- Discovery: an 18-question team questionnaire, a script and browser checks that reveal an app's Angular choices, and a register of 14 decisions developers keep or change.
- Fly.io: five apps (two web apps, two private APIs, an on-demand runner). Team sharing through exported files, since colleagues cannot reach Fly.io. A pre-recorded video is the final step.

### Phase 1: legacy AngularJS app (done)

- AngularJS 1.8 leave app: Apply, Approvals, Employees, Calendar, plus five shared features (left menu, breadcrumbs, pagination, links between pages, last 5 actions). `data-testid` on every element tests use.
- Mock API (json-server) with `POST /reset` and `GET /meta`; sample data generated around any date (`--today`); test data fixed at 2 March 2026, demo data around the real date.
- Data kept between restarts; `npm run reset:legacy` for a clean start; start scripts work on Mac and Windows.
- Technical walkthrough: [legacy-walkthrough.md](legacy-walkthrough.md) (architecture, file map, API contract, business rules, quirks to keep).

### Phase 2: Playwright suite (done)

- 54 tests tagged `@apply`, `@approvals`, `@search`, `@calendar`, `@shell`; page objects per screen; fixtures reset the app's own API and fix "today".
- **Gate met:** 162 of 162 across three runs in a row, no flaky tests.
- 4 parity tests comparing screen structure (ARIA snapshots) and exact API requests; pass legacy vs legacy, and shown to catch a changed button label and a changed API parameter.

### Decisions made today

| Decision | Choice | Why |
| --- | --- | --- |
| Migration style | One prompt, screen by screen, with checkpoints | Limits agent over-optimisation; drift caught while small |
| Pre-work | One guide, not a spec per screen | Simpler to write and review |
| Angular 22 features | Safe and simple; match the Holiday app; nothing deprecated | Supportable by the existing team |
| Change detection | Default, set explicitly on every component | Plain fields always refresh; OnPush would cause stale screens |
| API isolation | One API per app, built in Phase 1 | Tests on one app can never change the other's data |
| Sample data | Fixed test data plus demo data around any date | Repeatable tests, realistic demos |
| Approvals order | Most recently submitted first | A new request should be seen at once |
| Data on restart | Kept; reset on request | Restarts were wiping work |
| Approving with a short balance | Blocked, with an error on the row | Balance could go negative |
| Managers' own requests | Approved automatically | Nobody could approve them |
| Balance check on apply | Counts pending days of the same type | Two pending requests could exceed the balance |
| Failed API calls | App-wide error banner via an `$http` interceptor | Failures were silent, some looked like empty lists |
| Approve as two API calls; team list typed twice | Kept as legacy quirks | Realistic; the migration must copy them |
| Demo video | Last step of the plan | Results chapter needs real numbers |

### Code review: stops 1 to 5

1. **App skeleton:** module, config and run blocks. The supervisor rule lives in two places; an Angular guard will replace both.
2. **Routing:** routes, `resolve`, `$routeUpdate`, breadcrumb `crumbs`. Put titles in route `data`, never the route `title` (it would change the browser tab title).
3. **Services:** six singletons, promises vs Observables. An Observable does nothing until subscribed.
4. **Controllers:** `$scope` vs `controllerAs`, the deep `$watch`, oversized ApplyController.
5. **Directives:** isolate scope bindings `'<'`, `'@'`, `'&'`; no lifecycle hooks, because the older `.directive()` API is used.

Hard-rule ideas collected for the migration guide:
- Use route `data.title`, never the route `title`.
- Every business rule lives in `leave.rules.ts`; none inside components.
- Every `subscribe()` uses `takeUntilDestroyed()` or is replaced by the `async` pipe.

### Late decision

- **Status badge converted to AngularJS `.component()`** with `$onInit` and `$onChanges`, so the legacy app contains both directive styles found in real code. All 58 tests still pass (54 functional, 4 parity).

### Next session

1. Code review stops 6 and 7 (filters and events; the digest cycle).
2. Interactive review of the Playwright tests: config, fixtures, page objects, one spec line by line, parity.
3. Phase 3: discovery questionnaire, decision register, migration guide.
