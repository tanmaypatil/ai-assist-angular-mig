# Migration guide: Leave Manager, AngularJS 1.4 to Angular 22

Version 2, 25 December 2026. Used for the migration run of 25 December.

This is the one document the migrating agent follows. If it disagrees with any other document in `docs/`, this one wins. Every pattern in section 5 was compiled on Angular 22.3 and tried against our Playwright tests in a throwaway app before it was written here.

Contents:

1. What we are doing
2. Decisions
3. Hard rules
4. Concept map
5. Patterns to copy
6. Conventions and readability
7. Screen plan
8. File map
9. Quirks and traps
10. Tests and failure triage
11. The prompt

---

## 1. What we are doing

**Goal.** Rebuild `legacy-app/` (AngularJS 1.4.9, ui-router, ui-grid, ui-bootstrap, jQuery) as `modern-app/` (Angular 22). Users must not notice, except for the differences listed below.

**Done means** all functional tests and all parity tests pass on the new app, without editing a single test.

**Two sources of truth:**

| Question | Answer comes from |
| --- | --- |
| *What* must the app do? | The Playwright tests, then the legacy code |
| *How* should the code look? | This guide, then `holiday-app/` |

**Agreed visible differences.** Nothing else may look or behave differently.

1. The grids look like AG Grid, not ui-grid.
2. The date popup looks like Angular Material's.

---

## 2. Decisions

| ID | Decision | Choice | Decided by |
| --- | --- | --- | --- |
| D1 | Component style | NgModules, as in the Holiday app: `standalone: false`, one module per feature | Tanmay, 25 Dec |
| D2 | Template syntax | `@if`, `@for` with `track`, `@switch` | Default |
| D3 | Change detection | `ChangeDetectionStrategy.Eager`, written on every component | Default |
| D4 | Zone | zone.js | Default |
| D5 | State | Plain fields in components; a `BehaviorSubject` in a service for shared state | Default |
| D6 | Forms | Reactive forms | Default |
| D7 | Data loading | `HttpClient` returning Observables | Default |
| D8 | Inputs and outputs | `@Input` and `@Output` | Default |
| D9 | Dependency injection | Constructor | Default |
| D10 | Guards, interceptors | Classes | Default |
| D11 | Route loading | Eager | Default |
| D12 | HTTP backend | Angular 22 default (Fetch) | Default |
| D13 | Unit tests | None for this exercise; Playwright is the gate | Default |
| D14 | Styling | Bootstrap 3 CSS, unchanged | Default |
| D15 | Subscription cleanup | `takeUntilDestroyed()` or the `async` pipe | Tanmay, 23 Dec |
| D16 | Router | Angular Router with hash URLs | Tanmay, 25 Dec |
| D17 | Grid | AG Grid Community; Angular CDK tree for the organisation screen | Tanmay, 25 Dec |
| D18 | Widgets | Angular CDK dialog and accordion. Date picker: Angular Material's | Tanmay, 25 Dec |
| D19 | jQuery | Removed, together with `bootstrap.min.js` | Tanmay, 25 Dec |

"Default" means the rule "the Holiday app wins": the row copies what the Holiday app does today.

**Libraries allowed:** Angular, RxJS, zone.js, `bootstrap` 3 (CSS only), `ag-grid-angular`, `ag-grid-community`, `@angular/cdk`, `@angular/material` (date picker only). Nothing else.

---

## 3. Hard rules

1. **Keep the contract.** Route URLs, `data-testid` values, labels, visible messages, ARIA roles and API requests stay exactly as they are.
2. **No lost functionality,** however small. That includes what the old libraries give users for free: mouse and keyboard shortcuts, small buttons, saved settings.
3. **No improvements.** No redesign, no bug fixes, no new features. Write a suspected bug in `docs/MIGRATION_NOTES.md` and copy the behaviour.
4. **Never edit** `e2e/`, `legacy-app/` or `api/`.
5. **Write only the files the screen plan lists.** No extra helpers, base classes, libraries or performance work.
6. **Use only the patterns in sections 4 and 5.** If something is not covered, choose the simplest way the Holiday app would do it, and log the choice in the notes.
7. **Nothing deprecated** in Angular, and none of these: Signal Forms, `httpResource`, `resource`, `effect()`, signal inputs, `@Service()`.
8. **Every component** sets `changeDetection: ChangeDetectionStrategy.Eager`. Without it Angular 22 uses OnPush, and plain fields stop refreshing the screen.
9. **Every `subscribe()`** has `takeUntilDestroyed()` as the last operator in its pipe, or is replaced by the `async` pipe. Two exceptions: a service that lives as long as the app, and **saving** (pattern 5.3).
10. **Business rules live in `leave.rules.ts` only.** Components call them and never repeat them.
11. **TypeScript strict mode, no `any`.**
12. **No jQuery and no direct DOM changes.** The one exception is naming grid rows (pattern 5.4).

---

## 4. Concept map

| AngularJS 1.4 | Angular 22 |
| --- | --- |
| `angular.module`, `.config` | `AppModule`, `AppRoutingModule`, feature modules |
| `.constant` | An exported `const` in `core/constants.ts` |
| Controller with `$scope` or `vm` | Component class; `$scope` fields become public fields |
| Factory with `$http` | `@Injectable({ providedIn: 'root' })` class returning Observables |
| `$q` promise, `.then` | Observable, `.pipe(map, switchMap)` and `.subscribe` |
| `$rootScope.$broadcast` / `$on` | `BehaviorSubject` (has a current value) or `Subject` (just an event) in a service |
| `$scope.$watch` on a form | `form.valueChanges` |
| `$scope.$watch` for a derived value | A getter or a method |
| `$timeout` to wait for typing | `debounceTime(300)` |
| `$timeout` to wait for the screen | Not needed; remove it |
| ui-router state | Route in `app-routing.module.ts` |
| Abstract `app` state with `views/layout.html` | `LayoutComponent` as parent route, with `children` |
| `resolve: currentUser` | `CurrentUserResolver` class on the parent route |
| `$stateChangeStart` role check | `SupervisorGuard` class with `canActivate`. Angular runs guards **before** resolvers, so the guard itself waits for the current user |
| `$stateChangeSuccess` breadcrumbs | `BreadcrumbService` listening to `router.events` (`NavigationEnd`) |
| State `data` | Route `data`: `title`, `crumbs` |
| `ui-sref`, `ng-href="#/..."` | `routerLink` (writes a real `href="#/..."`) |
| `$location.search()` + `$locationChangeSuccess` | `route.queryParamMap` |
| `$stateParams` | `route.paramMap` |
| `ng-model` + ng-messages | Reactive form control + `@if (control.hasError(...))` |
| `ng-repeat`, `ng-if`, `ng-switch` | `@for`, `@if`, `@switch` |
| `ng-class`, `ng-disabled` | `[class.x]`, `[disabled]` |
| Directive with a template | Component with the same purpose |
| Filter | Pipe that calls `leave.rules.ts` |
| `$http` interceptor | `HttpErrorInterceptor` class, as in the Holiday app |
| `date:'dd MMM yyyy'` | `DatePipe` with the same format and no time zone argument |
| ui-grid | AG Grid (5.4 to 5.6) |
| ui-grid tree view | CDK tree (5.8) |
| `$('#x').modal()`, `$uibModal` | CDK `Dialog` (5.7) |
| `data-toggle="collapse"` | A boolean field and `@if` |
| `uib-accordion` | CDK accordion |
| `uib-datepicker-popup` | Material date picker (5.9) |
| `uib-tooltip` | AG Grid's `tooltipField` |
| `externalFilterService` | `shared/heading-filter.component.ts` and `shared/server-grid.ts` (5.5) |
| `infiniteScrollService` | A small method in the component (5.6) |
| `gridStateService` | AG Grid's column state in `localStorage` (5.4) |

---

## 5. Patterns to copy

### 5.1 Service

```ts
@Injectable({ providedIn: 'root' })
export class LeaveService {
  constructor(private http: HttpClient) {}

  /** One page of a supervisor's pending requests. */
  pendingFor(supervisorId: string, page: number, gridParams: Record<string, string>): Observable<Page<LeaveRequest>> {
    const params = new HttpParams({
      fromObject: { supervisorId, status: 'Pending', _page: page, _limit: 5, ...gridParams },
    });
    return this.http.get<LeaveRequest[]>('/api/leaves', { params, observe: 'response' }).pipe(
      map((response) => ({
        items: response.body ?? [],
        total: Number(response.headers.get('X-Total-Count')),
      })),
    );
  }
}
```

### 5.2 Loading a list

One `reload$` stream; every reason to reload calls `reload$.next()`.

```ts
private readonly reload$ = new Subject<void>();

constructor(private leaveService: LeaveService) {
  // switchMap drops an older answer that is still on its way.
  this.reload$.pipe(
    switchMap(() => this.leaveService.pendingFor(this.supervisorId, this.page, this.gridParams()).pipe(
      catchError(() => EMPTY),     // the banner shows the error; keep listening for the next reload
    )),
    takeUntilDestroyed(),
  ).subscribe((page) => {
    this.leaves = page.items;
    this.total = page.total;
  });
}
```

`catchError` must be **inside** `switchMap`. Outside it, one failed request ends the stream and the list never reloads again.

### 5.3 Saving

- **A save must always finish, even when the user leaves the screen.** Approving is two requests; stopping after the first leaves the request approved but the balance unchanged. So a `subscribe()` that saves has **no** `takeUntilDestroyed()`. It cannot leak: an HTTP request ends by itself. Say so in a comment.
- For the same reason, never use `switchMap` around a save. `switchMap` is for reading.
- For several saves in order, use `concatMap`. "Approve selected" needs this: each approval must see the balance the previous one left.

```ts
// Saving: no takeUntilDestroyed, so it finishes even if the user leaves the screen.
from(selectedLeaves).pipe(
  concatMap((leave) => this.approveOne(leave)),
).subscribe(...);
```

### 5.4 Grid

The grid only shows rows. The server sorts, filters and pages.

```html
<div data-testid="approvals-table">
  <ag-grid-angular class="approvals-grid"
    [rowData]="leaves" [columnDefs]="columns" [defaultColDef]="defaultColumn"
    [getRowId]="rowId" [processRowPostCreate]="nameRow"
    [enableFilterHandlers]="true" [ensureDomOrder]="true" [suppressColumnVirtualisation]="true"
    (gridReady)="onGridReady($event)" (sortChanged)="onSortChanged()" />
</div>
```

```ts
readonly defaultColumn: ColDef<LeaveRequest> = {
  comparator: () => 0,             // the server sorts; the grid must keep the server's order
  suppressHeaderMenuButton: true,
};
readonly columns: ColDef<LeaveRequest>[] = [
  { field: 'id', headerName: 'ID', width: 80 },
  { field: 'empName', headerName: 'Employee', flex: 1, cellRenderer: EmployeeCellComponent },
  { field: 'days', headerName: 'Days', width: 70, cellClassRules: { 'long-leave': (cell) => cell.value >= 3 } },
  { field: 'reason', headerName: 'Reason', flex: 1, tooltipField: 'reason' },
];

// AG Grid calls these two itself, so they are arrow functions: "this" stays the component.
readonly rowId = (row: GetRowIdParams<LeaveRequest>): string => row.data.id;
readonly nameRow = (row: ProcessRowParams<LeaveRequest>): void => {
  const leave = row.node.data;
  if (leave) {
    row.eRow.setAttribute('data-testid', 'approval-row-' + leave.id);
  }
};

private sortParams(): Record<string, string> {
  const sorted = this.gridApi?.getColumnState().find((column) => column.sort);
  if (!sorted) {
    return { _sort: 'createdAt,id', _order: 'desc,desc' };   // newest first
  }
  return { _sort: `${sorted.colId},id`, _order: `${sorted.sort},asc` };
}
```

- **`ensureDomOrder`** is required. Without it the rows look sorted on screen but are in the wrong order in the page, and the order tests fail.
- **Register the grid once,** in `app.module.ts`: `ModuleRegistry.registerModules([AllCommunityModule]);`
- **Select boxes:** a small cell component with `<input type="checkbox" [attr.aria-label]="'Select ' + leave.id">`. The component keeps the selected IDs. Do not use AG Grid's own row selection: its label is different.
- **Saved columns:** `getColumnState()` to `localStorage` (`leave.approvalsGrid`) after a sort, resize or move; `applyColumnState()` in `onGridReady`; `resetColumnState()` for Reset columns. An old ui-grid value under that key must be ignored.
- **CSV:** do not use AG Grid's export. It only sees the loaded page and puts quotes around numbers. Fetch all rows, then build the text in `approvals.csv.ts`.

### 5.5 Column filters

The filter boxes stay inside the column headings. `shared/heading-filter.component.ts` draws one box (or dropdown) and only reports what was typed. AG Grid itself never filters.

```ts
{ field: 'type', headerName: 'Type', ...headingFilter({ label: 'Filter by type', choices: LEAVE_TYPES, onFilter }) }
```

It uses AG Grid's `floatingFilterComponent` with `enableFilterHandlers` set to true (the older way is deprecated). Keep the labels: `Filter by type`, `Filter by employee`. Wait for the user to stop typing:

```ts
this.filterTyped$.pipe(debounceTime(300), takeUntilDestroyed())
  .subscribe(() => this.showFirstPage());
```

### 5.6 Loading while scrolling (Employees)

Keep the loaded rows in a field. On the grid's `(bodyScroll)` event, load the next page when fewer than 5 rows are left below, nothing is loading, and more rows exist:

```ts
const lastVisibleRow = this.gridApi.getLastDisplayedRowIndex();
const nearTheEnd = lastVisibleRow >= this.employees.length - 5;
```

Append with a new array: `this.employees = [...this.employees, ...page.items]`. A new filter starts again from page 1. Do not use AG Grid's infinite row model.

### 5.7 Dialog

The dialog is a component of its own, and it returns its answer.

```ts
this.dialog.open<string>(RejectDialogComponent, { data: leave, ariaLabelledBy: 'reject-title' })
  .closed
  .pipe(takeUntilDestroyed(this.destroyRef))
  .subscribe((comment) => {
    if (comment) { this.reject(leave, comment); }   // empty when the user cancelled
  });
```

```ts
export class RejectDialogComponent {
  form: FormGroup;

  constructor(fb: FormBuilder, private dialogRef: DialogRef<string>,
    @Inject(DIALOG_DATA) public leave: LeaveRequest) {
    this.form = fb.group({ comment: ['', [Validators.required, Validators.maxLength(200)]] });
  }

  cancel(): void { this.dialogRef.close(); }

  confirm(): void {
    if (this.form.valid) { this.dialogRef.close(this.form.value.comment); }
  }
}
```

Use Bootstrap's `modal-content`, `modal-header`, `modal-body` and `modal-footer` classes for the look. Add `@angular/cdk/overlay-prebuilt.css` to `angular.json`.

### 5.8 Tree (Organisation)

`<cdk-tree>` with `childrenAccessor` and `cdk-nested-tree-node`.

- Show children with `@if (tree.isExpanded(node))`, not `[hidden]`: closed rows must not be in the page.
- Put `data-testid="org-row-..."` on the row's own `<div>`, not around its children.
- The + and - signs come from CSS. The toggle button has only an `aria-label` and `aria-expanded`.

### 5.9 Date picker

Angular Material's date picker on a plain Bootstrap input, without `mat-form-field`. Add one prebuilt Material theme to `angular.json`, or the popup has no background.

A `LeaveDateAdapter` (extends `NativeDateAdapter`) does three things:

- shows dates as `08 May 2026`
- reads both `08 May 2026` and `2026-05-08`, and rejects anything else
- starts the week on Monday

Set `MAT_DATE_LOCALE` to `en-GB`. Weekends and past days are disabled with `[matDatepickerFilter]` and `[min]`, but can still be typed: `leave.rules.ts` reports them. Check `matDatepickerParse` before `required`, because a wrong date sets both.

---

## 6. Conventions and readability

**Read these Holiday app files first and match their style:**

- Component: `holidays/holiday-list/holiday-list.component.ts`
- Form: `holidays/holiday-form/holiday-form.component.ts`
- Service: `holidays/holiday.service.ts`
- Interceptor and guard: `core/http-error.interceptor.ts`, `core/hr-admin.guard.ts`

One difference: the Holiday app cleans up with `takeUntil(this.destroy$)`. Use `takeUntilDestroyed()` instead (D15).

**Readability rules:**

- **No tricks.** No line whose only purpose is a side effect, no clever one-liners. Named steps with a short comment.
- A component stays under about 200 lines, a template under about 100. Approvals may need its cell components in a separate file.
- Keep the domain words: `LeaveRequest`, `workingDays`, `approve()`.
- Two duplicated lines are better than a helper nobody can find.
- Explicit types on public members.
- Template expressions only read. They never change data.
- Each function in `leave.rules.ts` names its source: `// from leave-rules.service.js: isWeekend`.
- A pipe with more than two operators has a comment saying what it does.

**Folders:** `core/` (services, guard, interceptor, models), `shell/`, `shared/`, then one folder per feature: `employees/`, `leave/`, `calendar/`, `admin/`.

**Services:** `ng generate service` writes `@Service()` since Angular 22.1. Change it to `@Injectable({ providedIn: 'root' })`.

---

## 7. Screen plan

Work in this order. Stop for review after each row.

| Step | What | Tests to pass | Main decisions |
| --- | --- | --- | --- |
| 0 | Project setup: `modern-app/` on port 4200, `/api` to 3002, `ng lint` with complexity 10, no `any`, no unused imports; Bootstrap CSS and `app.css` copied; test servers added to `playwright.config.ts` by an engineer | `ng build`, `ng lint` | NgModules, hash URLs |
| 1 | Shell: layout, menu, breadcrumbs, recent actions, user switcher, error banner, pager, and an empty screen with its page title for every route | N1 to N4, B1, B2, B3, W1, W2 | Guard, resolver, `CurrentUserService` |
| 2 | Employees and profile | `@search` | First AG Grid; loading while scrolling |
| 3 | Apply for leave | `@apply`; PG, R and E tests that use My requests | `leave.rules.ts`, date picker, employee picker dialog |
| 4 | Approvals | `@approvals`, PG tests | Largest screen: filters, bulk approve, reject dialog, CSV, saved columns |
| 5 | Leave calendar | `@calendar`, L tests | Hand-built month grid; accordion |
| 6 | Admin: leave types, organisation | `@admin` | Edit in the grid; CDK tree |
| 7 | Everything | All functional and parity tests, three runs in a row | None |

Shell tests (`@shell`) use several screens, so some can only pass once those screens exist. Until then they are "not yet", not failures.

---

## 8. File map

| Legacy | New (`modern-app/src/app/`) |
| --- | --- |
| `app.module.js`, `app.config.js` | `app.module.ts`, `app-routing.module.ts`, `core/constants.ts` |
| `app.run.js` | `core/supervisor.guard.ts`, `core/current-user.resolver.ts`, `shell/breadcrumb.service.ts` |
| `views/layout.html`, `shell.controller.js`, `index.html` header | `app.component.*`, `shell/layout.component.*` |
| `side-nav`, `breadcrumbs`, `recent-actions` directives | `shell/side-nav.component.*`, `shell/breadcrumbs.component.*`, `shell/recent-actions.component.*` |
| `pager`, `leave-status-badge` directives | `shared/pager.component.*`, `shared/leave-status-badge.component.ts` |
| `working-days.filter.js` | `shared/working-days.pipe.ts` |
| `user.service.js` | `core/current-user.service.ts` |
| `employee.service.js`, `leave.service.js`, `leave-type.service.js`, `recent-actions.service.js` | `core/employee.service.ts`, `core/leave.service.ts`, `core/leave-type.service.ts`, `core/recent-actions.service.ts` |
| `leave-rules.service.js`, `validate()` in `apply.controller.js` | `core/leave.rules.ts` |
| `http-error.interceptor.js` | `core/http-error.interceptor.ts`, `core/error.service.ts` |
| (data shapes) | `core/models.ts`: `Employee`, `LeaveRequest`, `LeaveType`, `RecentAction`, `Page<T>` |
| `employees.controller.js`, `employee-profile.controller.js` | `employees/employees.component.*`, `employees/employee-profile.component.*`, `employees/employee-cells.component.ts` |
| `apply.controller.js` | `leave/apply.component.*`, `leave/leave-date-adapter.ts` |
| `employee-picker.directive.js` | `leave/employee-picker.component.*`, `leave/employee-picker-dialog.component.*` |
| `approvals.controller.js`, `views/grid/approval-*.html` | `leave/approvals.component.*`, `leave/approval-cells.component.ts`, `leave/reject-dialog.component.*`, `leave/approvals.csv.ts` |
| `calendar.controller.js` | `calendar/calendar.component.*` |
| `leave-types.controller.js`, `organisation.controller.js` | `admin/leave-types.component.*`, `admin/organisation.component.*` |
| `external-filter.service.js` | `shared/heading-filter.component.ts`, `shared/server-grid.ts` (sort order and text for the server) |
| `infinite-scroll`, `grid-state` services | No file: patterns 5.4 and 5.6 inside the components |
| `grid-templates.run.js` | No file: not needed |

Each feature folder also has its module, for example `leave/leave.module.ts`.

---

## 9. Quirks and traps

**Quirks to keep, not fix:**

- Approving is two requests (status, then balance), with no undo if the second fails.
- Unknown URLs and the home page go to `/apply`.
- Approvals show the newest submitted request first.
- A "viewed" recent action is skipped only when it repeats the latest one.
- The calendar shows Pending and Approved requests, plus the highlighted one whatever its status.
- Switching user clears the Apply form and returns My requests to page 1.
- The employee ID search trims and upper-cases what was typed.
- The Leave types screen maintains data that the Apply form does not use.
- `localStorage` keys keep their names: `leave.currentUserId`, `leave.navCollapsed`, `leave.approvalsGrid`.

**Traps:**

| Trap | What to do |
| --- | --- |
| Hash URLs: moving between screens does not reload the page | Never rely on a fresh start; clean up in the component |
| `new Date('2026-05-08')` is midnight in London, not here | Build dates from year, month and day |
| Option values like `0: E1001` | Use `[value]="employee.id"`, never `[ngValue]`, in dropdowns |
| A user filter containing `(` or `.` | The server reads filters as regular expressions: escape them, as `external-filter.service.js` does |
| The filter text and the page number change together | Go back to page 1 once, and load once |
| Changing data inside a grid row | Give AG Grid a new array, or call `redrawRows` for that row (needed for `data-unsaved`) |
| Angular removes the white space between tags, so buttons and labels touch | `"preserveWhitespaces": true` under `angularCompilerOptions` in `tsconfig.json` |
| Material text is tiny: it is measured in `rem`, and Bootstrap 3 makes 1rem 10px | Set Material's `--mat-datepicker-*-text-size` variables in px |
| Component elements such as `cdk-accordion-item` are `display: inline`, so a panel loses its box | Give them `display: block` in `styles.css` |
| CDK dialogs open in the middle; Bootstrap's open at the top | `.leave-dialog { align-self: flex-start; margin-top: 30px; }` |
| `required` on a legacy field also tells screen readers | With `Validators.required`, add `aria-required="true"` in the template |
| A grid option that draws a control, such as `enableSelectAll`, is easy to miss | Go through the legacy `gridOptions` line by line |
| Old libraries give users things our code never mentions: Shift + click, an x in a filter, keyboard keys, buttons in a popup | Before migrating a screen, read the library's templates and event handlers, list every one, and write a test for each |
| Saved state in the browser has the old library's format | Read the old format too (`saved-columns.ts`), and keep the same web address |
| Material ignores Escape while its popup is opening | Turn its animations off (`MATERIAL_ANIMATIONS`) |
| The grid shows its own "no rows" text | Turn it off; the legacy app has its own message |

---

## 10. Tests and failure triage

After each screen:

```bash
cd modern-app && npx ng build && npx ng lint && cd ..
npx playwright test --project=legacy --project=modern --grep @approvals     # the screen's tag
npm run test:parity -- --grep @approvals
```

Parity compares the new app with the legacy app. Grids are compared by the text of their rows; everything else by the outline a screen reader sees.

| Legacy | Modern | Meaning | Action |
| --- | --- | --- | --- |
| Pass | Pass | Good | Continue when parity passes too |
| Pass | Fail | The new code is wrong | Fix the new code, never the test |
| Fail | Fail | Test or environment problem | Stop and report |
| Fail | Pass | Legacy environment is broken | Stop and report |

**Then look at both apps side by side.** Tests report only what they check. Compare a screenshot of every screen, and every dialog and popup, in both apps. In the first migration this found a lost "select all" box, a panel without its border and tiny text, while all tests passed. If a behaviour is missing, first write the test, see it pass on legacy and fail on modern, then fix the code.

**Three failed attempts on the same test: stop and report.** Log every fix in `docs/MIGRATION_NOTES.md`: test, symptom, cause, fix.

---

## 11. The prompt

```text
Migrate the AngularJS app in ./legacy-app to Angular 22 in ./modern-app, one step at a time.

First read, completely:
1. docs/MIGRATION_GUIDE.md. Follow it exactly. It wins over any other document.
2. The Holiday app files named in section 6. Match their style.
3. ./e2e. Read-only.

Work through the screen plan (section 7) in order. For each step:
1. Tell me in five lines which files you will write and the main decisions. Wait for my OK.
2. Write only those files.
3. Run the build, lint and tests from section 10.
4. Use the triage table for every failure. Fix only "legacy pass, modern fail". Otherwise stop.
5. Log every fix and every choice the guide did not cover in docs/MIGRATION_NOTES.md.
6. After three failed attempts on the same test, stop and report.
7. When everything passes, summarise the change and wait for my review.

Never edit ./e2e, ./legacy-app or ./api.
```
