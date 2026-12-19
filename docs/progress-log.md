# Progress log

One entry per working session, newest first. Each entry records what was done, what was decided and why, and what comes next.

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
