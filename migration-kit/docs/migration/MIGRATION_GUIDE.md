# Migration guide: AngularJS to Angular

Version 1, 28 December 2026. For any AngularJS 1.x application, moving to Angular 22.

**Who reads this.** The AI agent follows it as written. Engineers read it to review the agent's work. Everything specific to one application is in `APP_SHEET.md`, next to this file. If the two disagree, the app sheet wins.

**Status of the patterns.** Every code sample in section 7 was compiled on Angular 22.3.

Contents:

1. The approach
2. Hard rules
3. Discover: what must not be lost
4. Decide: choices and defaults
5. Protect: tests on the old app
6. Concept map
7. Patterns to copy
8. Conventions and readability
9. Migrate: the working order
10. Traps
11. When a test fails
12. Done means
13. Helper files

---

## 1. The approach

**Goal.** Rebuild the old application in Angular. Users must not notice, except for the differences listed in the app sheet.

| Step | Skill | Result | People check |
| --- | --- | --- | --- |
| 1. Discover | `/migration-discover` | A filled-in `APP_SHEET.md` | Is every behaviour listed? Are the decisions right? |
| 2. Protect | `/migration-protect` | Playwright tests that pass on the **old** app | Does every listed behaviour have a test? |
| 3. Migrate | `/migration-run` | The new app, with all tests passing on both | Tests, side-by-side comparison, screenshots, code review |

Each step is one command. The agent stops after steps 1 and 2 until the gate in the app sheet is signed.

### Who does what

Each command covers all screens. No prompts or tests per screen are needed.

| | Developer | Agent |
| --- | --- | --- |
| Start | Writes `APP_BRIEF.md`: what the application is for, its key functionality, what the code does not show | |
| Discover | Answers the open questions, corrects the list | Reads all code and libraries, lists all behaviours |
| Protect | Reads the summary, not every test | Generates **all** tests for all screens in one run, and proves them on the old app |
| Migrate | Reviews the result | Migrates all screens in one run, tests and fixes |

The brief says what matters most. The old code says everything else. If they contradict each other, the agent asks and does not choose. A brief can be this short:

```text
What it is for
  Order clerks use it to enter, change and ship customer orders.

Key functionality
  1. A clerk can ship an order only when it is fully paid.
  2. Orders above 10,000 need a second approval.
  3. A cancelled order gives the stock back.

What the code does not show
  On the last day of the month, shipping closes at 17:00.
```

**Extra instructions are optional.** A developer or tester can add them for any screen, in section 6 of the brief or behind the command: `/migration-protect Orders: also test a partial delivery`. The agent then adds to what exists. Without such instructions it does the complete job on its own.

### The code we want

A developer who has never seen this code must be able to open a file, understand it and **fix it by hand, during a production incident, without the AI agent**. Everything else in this guide serves that. It means:

1. **Friendly to developers.** The code says what it does, in the words of the business. A reader should not have to know a trick.
2. **Proven features only.** No signals, `computed`, `effect`, signal inputs, Signal Forms, `resource` or `httpResource`. A migration changes one thing at a time; these can come later, screen by screen.
3. **No optimising without a measured problem.** No OnPush, no caching, no lazy loading, no virtual scrolling, no clever RxJS "for performance", unless the old app had it or somebody measured a problem and wrote it in the app sheet.
4. **When two solutions work, take the one that is easier to debug,** even if it is longer.

Section 8 turns this into rules, and `lint-template/eslint.config.js` checks many of them automatically.

**Two sources of truth:**

| Question | Answer comes from |
| --- | --- |
| *What* must the app do? | The tests, then the app sheet, then the old code |
| *How* should the code look? | The app sheet's decisions, then this guide, then the reference app if the app sheet names one |

---

## 2. Hard rules

1. **Keep the contract.** Addresses (URLs), labels, visible messages, keyboard use, roles for screen readers and API requests stay as they are.
2. **No lost functionality,** however small. That includes what the old libraries give users for free: shortcuts, small buttons, saved settings.
3. **No improvements.** No redesign, no bug fixes, no new features. Write a suspected bug in `MIGRATION_NOTES.md` and copy the behaviour.
4. **Never change a test to make it pass.** In step 3 the tests and the old application are read-only.
5. **Only the libraries the app sheet allows.** Never add one without asking.
6. **Only the patterns in this guide.** If something is not covered, choose the simplest way and log the choice in `MIGRATION_NOTES.md`.
7. **Proven features only** (section 1). Nothing deprecated, nothing experimental, and none of the signal-based features, even when they are stable.
8. **Every component sets its change detection explicitly.** Without it, Angular 22 uses OnPush, and plain fields stop refreshing the screen.
9. **Every `subscribe()` that reads data** ends with `takeUntilDestroyed()`, or is replaced by the `async` pipe. **A `subscribe()` that saves has neither:** a save must finish even if the user leaves the screen.
10. **Business rules live in plain functions,** in one file per subject. Components call them and never repeat them.
11. **TypeScript strict mode, no `any`.**
12. **No jQuery and no direct changes to the page.**
13. **No secrets and no customer data** in code, tests, recordings or notes.

---

## 3. Discover: what must not be lost

Tests protect only what is listed here. The behaviours most often missed come from the old widget libraries, because the application's own code never mentions them.

### 3.1 Read the code

1. Read `APP_BRIEF.md`. Its key functionality comes first in the behaviour list and gets the most tests.
2. Run `node tools/discover-angularjs.mjs <old app folder>` and save the result as `inventory.md`.
3. Read every route, controller, service, directive, filter and template it lists.
4. For each screen, write down: its address, who may open it, what it loads, what the user can do, the rules and messages, and what it saves.

### 3.2 List what each library gives users for free

For every widget library, open its own templates, event handlers and default options. Do not rely on memory. List what a user can do with the mouse, with the keyboard and with small buttons, and what the browser remembers.

| Widget | Look for |
| --- | --- |
| **Data grid** | Sorting by several columns (Shift + click); Shift + click to select a range; select all; the x that clears a filter; column resize, move and hide; saved widths and order; column menu; copying cells; keyboard movement; edit keys (Enter, Escape, Tab); what an export contains, and in which column order |
| **Date picker** | Today, Clear and Done buttons; typing a date, and which formats; arrow keys; Escape; jumping to a month or year; first day of the week; disabled days |
| **Dialog** | Escape and clicking outside; which field has the focus on opening and after closing; what Back does while it is open |
| **Dropdown, typeahead, select2** | Typing to search; arrow keys and Enter; clearing; more than one choice; loading while typing |
| **Tabs, accordion, collapse** | Space and Enter keys; whether hidden parts keep what was typed; whether the choice is in the address |
| **Tree** | Expand all; keyboard; whether open branches are remembered |
| **File upload** | Drag and drop; several files; size and type limits; progress; cancelling |
| **Charts** | Tooltips; hiding a series through the legend; zoom; saving as an image |

### 3.3 Look outside the code

- **Browser storage:** every key, its format and who reads it.
- **Addresses people have saved:** bookmarks, links in e-mails, links from other applications.
- **Browser behaviour:** Back, Refresh, opening in a new tab, printing, autofill, zoom.
- **Other systems:** single sign-on, session timeout, analytics, logging, embedding in another page.
- **People:** ask a daily user, a tester and a support engineer what they do that the list does not mention.

Every line gets an ID (`B-001`, `B-002`, ...) in the app sheet. The IDs return in the test names.

---

## 4. Decide: choices and defaults

Decide once, before any code. **If you already have an Angular application your team knows, copy its choices** and name it in the app sheet as the reference app. Otherwise use the defaults. They favour code that is easy to read and to debug over the newest style. A choice that brings in signals or OnPush needs the tech lead's name in the app sheet, and a change in the lint rules.

| ID | Decision | Default | Choose differently when |
| --- | --- | --- | --- |
| D1 | Components | Standalone, as the Angular CLI creates them | The reference app uses NgModules |
| D2 | Template syntax | `@if`, `@for` with `track`, `@switch` | Never: the older directives are deprecated |
| D3 | Change detection | `ChangeDetectionStrategy.Eager` on every component | The reference app uses OnPush everywhere |
| D4 | Zone | zone.js. New projects leave it out: add it to `polyfills` and use `provideZoneChangeDetection()` | The reference app runs without it |
| D5 | State | Plain fields; a `BehaviorSubject` or `Subject` in a service when shared | The reference app uses signals or a store |
| D6 | Forms | Reactive forms | The reference app uses template-driven forms |
| D7 | Data loading | `HttpClient` returning Observables | |
| D8 | Inputs, outputs | `@Input`, `@Output` | The reference app uses `input()`, `output()` |
| D9 | Dependency injection | Constructor | The reference app uses `inject()` |
| D10 | Guards, interceptors | Classes | The reference app uses functions |
| D11 | Loading of screens | All at once | The application is large: load per feature |
| D12 | Router | Angular Router; keep `#/` addresses if the old app has them | |
| D13 | Styling | Keep the old CSS files unchanged | A redesign is a separate project, later |
| D14 | jQuery | Remove | |
| D15 | Widget libraries | See the next table | |

Usual replacements. Check the licence and your organisation's approval list first.

| Old | Usual replacement | Watch out |
| --- | --- | --- |
| ui-grid, ng-grid, ngTable | AG Grid Community, or a plain table for simple lists | Tree data, grouping and Excel export need the paid edition |
| ui-grid tree | Angular CDK tree | |
| Bootstrap `.modal()`, `$uibModal` | Angular CDK `Dialog` | Opens in the middle; the old one opened at the top |
| `uib-accordion`, tabs | Angular CDK accordion; Material or hand-made tabs | |
| `data-toggle="collapse"` | A boolean field and `@if`, or `[hidden]` when typed text must survive | |
| `uib-datepicker-popup` | Angular Material date picker | No Today, Clear or Done buttons unless you add them |
| `uib-typeahead`, select2, ui-select | Angular Material autocomplete, or ng-select | |
| angular-translate | ngx-translate, or Angular's own i18n | The own i18n builds one app per language |
| Restangular, `$resource` | A plain service with `HttpClient` | |
| Moment.js | date-fns, or Angular's `DatePipe` for display | |

---

## 5. Protect: tests on the old app

The agent generates all tests, for all screens, in one run and without a prompt per screen. It works from the behaviour list in the app sheet, **before any new code exists**. They must pass on the old app. That proves they describe what the application does, not what the agent assumed.

### 5.1 Three kinds of checks

| Check | Question it answers | Files |
| --- | --- | --- |
| **Functional tests** | Does this app do what the list says? | `e2e/specs/`, one file per screen |
| **Parity tests** | Do both apps show and send the same? | `e2e/parity/`, one test per screen |
| **Screenshots side by side** | What did nobody think of? | Taken in step 3, looked at by a person |

Templates for the setup are in `e2e-templates/`. If they are missing, see section 13.

### 5.2 Rules for the tests

- **Never depend on the old technology.** No `ng-`, `ui-grid-` or `uib-` classes, no `angular.element`. Find things as a user does: `getByRole`, `getByLabel`, `getByText`. The same test must run on both apps.
- **Where that is impossible,** add a `data-testid` to the old template. It is the only change allowed in the old app.
- **Name each test after its behaviour ID:** `B-014 Shift + click selects every row in between`.
- **Tag each file with its screen:** `{ tag: '@orders' }`. The agent runs one screen at a time.
- **Check the result, not the call.** After a save, check what the server holds or what the screen shows after a reload.
- **Test failures too:** server error, no connection, slow answer, answers in the wrong order, double click on Save.
- **Fix the clock and the time zone.** Use `page.clock.install`, not `setFixedTime`: a clock that stands still also stops the code that waits for the user to finish typing.
- **No fixed waiting times.** Wait for something the user can see.
- **Readable for a person who does not know Playwright.** Page objects with plain names, no clever helpers.

### 5.3 Test data

Every test must start from the same data. Choose one way in the app sheet:

| Way | When | Watch out |
| --- | --- | --- |
| **A. Mock server** with a reset address | The API is small or well described | It must answer like the real one, including errors and sorting |
| **B. Test environment** with data you can reset | Such an environment exists | Other people's tests change the data |
| **C. Recorded answers** (`e2e-templates/replay-api.ts`) | The back end cannot be reset or copied | Every request must be in the recording; record again when the steps change |

A recording holds real answers. Record with invented data only, and check the file for names, account numbers and tokens before you commit it.

### 5.4 Prove that the tests work

1. All tests pass on the old app, **three times in a row**.
2. Every behaviour ID has at least one test, or a written reason why not.
3. **Break the old app on purpose** in at least three places, in a copy: change a rule, a message and a request. A test must fail each time.
4. Run the parity tests with the old app on both sides. They must pass, or they report differences that are not real.

---

## 6. Concept map

| AngularJS | Angular |
| --- | --- |
| `angular.module`, `.config` | `app.config.ts` and `app.routes.ts` (or NgModules, see D1) |
| `.constant`, `.value` | An exported `const` |
| `.run` | `provideAppInitializer`, or a service |
| Controller with `$scope` or `vm` | Component class; `$scope` fields become public fields |
| Service or factory with `$http` | `@Injectable({ providedIn: 'root' })` class returning Observables |
| `$q`, `.then` | Observable with `.pipe(map, switchMap)` and `.subscribe` |
| `$q.all` | `forkJoin` |
| `$rootScope.$broadcast`, `$on` | A `Subject` (an event) or `BehaviorSubject` (has a current value) in a service |
| `$scope.$watch` on a form | `form.valueChanges` |
| `$scope.$watch` for a calculated value | A getter or a method |
| `$timeout` to wait for typing | `debounceTime` |
| `$timeout(0)` to wait for the screen | Usually not needed; remove it |
| `$interval` | `timer` or `interval`, with `takeUntilDestroyed()` |
| `$scope.$on('$destroy')` | `takeUntilDestroyed()`, or `DestroyRef.onDestroy` |
| `ngRoute` route, ui-router state | Route |
| Nested ui-router states | Parent route with `children` and a `<router-outlet>` |
| Several named views in one state | Usually one layout component; named outlets only if they change separately |
| `resolve` | Resolver class |
| `$stateChangeStart`, `$routeChangeStart` checks | Guard class. Guards run **before** resolvers |
| `ui-sref`, `ng-href="#/..."` | `routerLink` |
| `$stateParams`, `$routeParams` | `route.paramMap` |
| `$location.search()` | `route.queryParamMap` |
| `ng-model` with ng-messages | Reactive form control with `@if (control.hasError(...))` |
| `ng-model-options` debounce | `debounceTime` on `valueChanges` |
| `ng-repeat ... track by` | `@for (... ; track ...)` |
| `ng-if`, `ng-switch` | `@if`, `@switch` |
| `ng-show`, `ng-hide` | `[hidden]`, or `@if` when nothing inside must be kept |
| `ng-class`, `ng-style`, `ng-disabled` | `[class.x]`, `[style.x]`, `[disabled]` |
| `ng-include` | A component |
| `ng-bind-html` with `$sce` | `[innerHTML]`. Angular cleans it; never switch that off without a security review |
| Directive with a template, `.component` | Component |
| Directive that only adds behaviour | Attribute directive |
| `transclude` | `<ng-content>` |
| Isolate scope `=`, `<`, `@`, `&` | `@Input` and `@Output` |
| `require: '^parent'` | Inject the parent component |
| Filter in a template | Pipe |
| `orderBy`, `filter` in a template | A sorted or filtered field in the component |
| `$http` interceptor | `HttpInterceptor` class |
| `$exceptionHandler` | `ErrorHandler` |
| `$cookies`, `ngStorage` | A small service around `document.cookie` or `localStorage`, same keys |

---

## 7. Patterns to copy

**Why there is code here.** These samples show the agent the style we want, so every screen looks as if one careful developer wrote it. Without them, the agent chooses its own style, which can differ from screen to screen and bring in newer features. They also let the team agree on the style before any code is written.

**`Orders` is invented.** Nothing here is copied into your application. The agent copies the structure and uses the names of your own screens. To change the style of the whole new application, change these samples before step 3.

### 7.1 Service

```ts
@Injectable({ providedIn: 'root' })
export class OrderService {
  constructor(private http: HttpClient) {}

  /** One page of orders. filters: only the ones the user filled in. */
  list(page: number, filters: Record<string, string>): Observable<Page<Order>> {
    const params = new HttpParams({ fromObject: { page, ...filters } });
    return this.http.get<Order[]>('/api/orders', { params, observe: 'response' }).pipe(
      map((response) => ({
        items: response.body ?? [],
        total: Number(response.headers.get('X-Total-Count')),
      })),
    );
  }

  ship(order: Order): Observable<Order> {
    return this.http.patch<Order>(`/api/orders/${order.id}`, { status: 'Shipped' });
  }
}
```

### 7.2 Component that loads a list

One `reload$` stream. Every reason to load again calls `reload$.next()`.

```ts
@Component({
  selector: 'app-orders',
  templateUrl: './list.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class OrdersComponent implements OnInit {
  orders: Order[] = [];
  total = 0;
  page = 1;
  busy = false;

  private customerFilter = '';
  private readonly reload$ = new Subject<void>();
  private readonly filterTyped$ = new Subject<void>();

  constructor(private orderService: OrderService, private destroyRef: DestroyRef) {}

  ngOnInit(): void {
    this.reload$.pipe(
      // switchMap drops an older answer that is still on its way.
      switchMap(() => this.orderService.list(this.page, this.filters()).pipe(
        catchError(() => EMPTY),   // the error banner shows it; keep listening for the next reload
      )),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((result) => {
      this.orders = result.items;
      this.total = result.total;
    });

    // Wait until the user stops typing, then start again from page 1.
    this.filterTyped$.pipe(
      debounceTime(300),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(() => {
      this.page = 1;
      this.reload$.next();
    });

    this.reload$.next();
  }

  onFilterTyped(event: Event): void {
    this.customerFilter = (event.target as HTMLInputElement).value;
    this.filterTyped$.next();
  }

  shipAll(selected: Order[]): void {
    this.busy = true;
    // Saving: no takeUntilDestroyed, so it finishes even if the user leaves the screen.
    // concatMap: one after the other, in the order the user sees.
    from(selected).pipe(
      concatMap((order) => this.orderService.ship(order)),
      catchError(() => EMPTY),   // the error banner shows it
      finalize(() => {
        this.busy = false;
        this.reload$.next();
      }),
    ).subscribe();
  }

  /** Leaves empty filters out: Angular would send the text "undefined" for a missing value. */
  private filters(): Record<string, string> {
    return this.customerFilter ? { customer: this.customerFilter } : {};
  }
}
```

```html
<input type="text" aria-label="Filter by customer" (input)="onFilterTyped($event)">

@if (total === 0) {
  <p>No orders found.</p>
} @else {
  <ul>
    @for (order of orders; track order.id) {
      <li [class.cancelled]="order.status === 'Cancelled'">{{ order.customer }}</li>
    }
  </ul>
}
```

- **`catchError` must be inside `switchMap`.** Outside it, one failed request ends the stream and the list never loads again.
- **`switchMap` is for reading, `concatMap` is for saving.** `switchMap` cancels what is still running; for a save that could leave half the work done.

### 7.3 Form

```ts
/** AngularJS trims text before it checks "required". Angular does not, so this validator does. */
export function requiredText(control: AbstractControl<string>): ValidationErrors | null {
  return control.value.trim() ? null : { required: true };
}

@Component({
  selector: 'app-cancel-order',
  imports: [ReactiveFormsModule],
  templateUrl: './form.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class CancelOrderComponent {
  form: FormGroup<{ reason: FormControl<string> }>;

  constructor(formBuilder: FormBuilder) {
    this.form = formBuilder.group({
      reason: formBuilder.nonNullable.control('', requiredText),
    });
  }

  submit(): void {
    if (this.form.invalid) { return; }
    const reason = this.form.getRawValue().reason.trim();
    this.cancelOrder(reason);
  }

  private cancelOrder(reason: string): void {
    console.log(reason);
  }
}
```

```html
<form [formGroup]="form" (ngSubmit)="submit()">
  <label for="reason">Reason</label>
  <textarea id="reason" formControlName="reason" aria-required="true"></textarea>
  @if (form.controls.reason.touched && form.controls.reason.hasError('required')) {
    <div role="alert">Reason is required.</div>
  }
  <button type="submit" [disabled]="form.invalid">Cancel order</button>
</form>
```

### 7.4 Shared data and events

```ts
@Injectable({ providedIn: 'root' })
export class CurrentUserService {
  private readonly changed = new Subject<void>();
  private readonly user$: Observable<User>;

  /** Replaces $rootScope.$broadcast('userChanged'): a screen that cares subscribes to this. */
  readonly changed$: Observable<void> = this.changed.asObservable();

  constructor(http: HttpClient) {
    this.user$ = http.get<User>('/api/me').pipe(shareReplay(1));   // loaded once, shared by everyone
  }

  ready(): Observable<User> {
    return this.user$;
  }
}
```

### 7.5 Guard, routes and start-up

```ts
@Injectable({ providedIn: 'root' })
export class AdminGuard implements CanActivate {
  constructor(private currentUser: CurrentUserService, private router: Router) {}

  canActivate(): Observable<boolean | UrlTree> {
    // Angular runs guards BEFORE resolvers, so the guard waits for the user itself.
    return this.currentUser.ready().pipe(
      map((user) => user.isAdmin ? true : this.router.parseUrl('/home')),
    );
  }
}
```

```ts
export const routes: Routes = [
  { path: 'orders', component: OrdersComponent, canActivate: [AdminGuard], data: { title: 'Orders' } },
  { path: '**', redirectTo: 'orders' },
];

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withHashLocation()),       // only when the old app has #/ in its addresses
    provideHttpClient(withInterceptorsFromDi()),     // so class interceptors work
  ],
};
```

### 7.6 Dialog

The dialog is a component of its own, and it returns its answer.

```ts
@Component({
  selector: 'app-confirm-dialog',
  template: `
    <h2 id="confirm-title">Ship order {{ order.id }}?</h2>
    <button type="button" (click)="close(false)">Cancel</button>
    <button type="button" (click)="close(true)">Ship</button>`,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class ConfirmDialogComponent {
  constructor(private dialogRef: DialogRef<boolean>, @Inject(DIALOG_DATA) public order: Order) {}

  close(confirmed: boolean): void {
    this.dialogRef.close(confirmed);
  }
}
```

```ts
askBeforeShipping(order: Order): void {
  this.dialog.open<boolean>(ConfirmDialogComponent, { data: order, ariaLabelledBy: 'confirm-title' })
    .closed
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe((confirmed) => {
      if (confirmed) { this.ship(order); }   // empty when the user pressed Escape
    });
}
```

Add `@angular/cdk/overlay-prebuilt.css` to the styles in `angular.json`.

### 7.7 Data grid (AG Grid)

Use this when the old app has ui-grid or a similar library, and the server sorts, filters and pages. The grid then only shows rows.

```ts
@Component({
  selector: 'app-order-grid',
  imports: [AgGridAngular],
  templateUrl: './grid.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class OrderGridComponent {
  orders: Order[] = [];
  private gridApi: GridApi<Order> | null = null;

  readonly defaultColumn: ColDef<Order> = {
    comparator: () => 0,   // the server sorts; the grid must keep the server's order
  };
  readonly columns: ColDef<Order>[] = [
    { field: 'id', headerName: 'ID', width: 90 },
    { field: 'customer', headerName: 'Customer', flex: 1, tooltipField: 'customer' },
    { field: 'amount', headerName: 'Amount', width: 110 },
  ];

  // AG Grid calls this itself, so it is an arrow function: "this" stays the component.
  readonly rowId = (row: GetRowIdParams<Order>): string => row.data.id;

  onGridReady(event: GridReadyEvent<Order>): void {
    this.gridApi = event.api;
  }

  /** The sort order the user chose in the headings, as query parameters. */
  sortParams(): Record<string, string> {
    const sorted = this.gridApi?.getColumnState().find((column) => column.sort);
    if (!sorted?.sort) { return { sort: 'id', order: 'asc' }; }
    return { sort: sorted.colId, order: sorted.sort };
  }

  onSortChanged(): void {
    console.log(this.sortParams());
  }
}
```

```html
<ag-grid-angular style="display: block; height: 400px"
  [rowData]="orders" [columnDefs]="columns" [defaultColDef]="defaultColumn" [getRowId]="rowId"
  [ensureDomOrder]="true"
  (gridReady)="onGridReady($event)" (sortChanged)="onSortChanged()" />
```

- **Register the grid once,** at start-up: `ModuleRegistry.registerModules([AllCommunityModule]);`
- **`ensureDomOrder` is required.** Without it, rows look sorted but are in another order in the page. Tests and screen readers then read the wrong order.
- **Filter boxes inside the headings:** use `floatingFilterComponent` with `enableFilterHandlers`. The component only reports what was typed; the server filters.
- **Selecting rows:** compare with the behaviour list first. Shift + click and select all must work as before.
- **Export:** the grid's own export contains only the loaded page. For all rows, ask the server and build the file yourself.

---

## 8. Conventions and readability

The person who debugs this code in production did not write it. Write for that person.

### Readable

- **No tricks.** No line whose only purpose is a side effect, no clever one-liners. Named steps, with a short comment that says why.
- **Keep the words of the business.** If users say "shipment", the class is called `Shipment`.
- A component has at most about 200 lines, a template about 100, a function about 60. Complexity is at most 10.
- Two duplicated lines are better than a helper nobody can find. No base classes, no custom RxJS operators.
- Explicit types on public members.
- Templates only read. They never change data.
- Each business rule names its source: `// from order-rules.service.js: canShip`.
- A pipe with more than two operators has a comment that says what it does.
- One folder per feature, plus `core/` (services, guards, interceptors, models), `shell/` (menu, header) and `shared/`.

### Not this, but this

```ts
// Not this: short, but you have to decode it, and you cannot stop the debugger in the middle.
get canSubmit() { return !this.busy && !!this.form?.valid && !Object.values(this.errors).some(Boolean); }

// This: each step has a name. A breakpoint on the last line shows every value.
get canSubmit(): boolean {
  const noRuleBroken = Object.values(this.errors).every((error) => !error);
  const formIsComplete = this.form.valid;
  return formIsComplete && noRuleBroken && !this.busy;
}
```

### Easy to fix in production

- **One screen, one obvious file.** The name of the screen, its address and its component match, so a developer finds the file from the address alone.
- **Name the steps.** Use named methods instead of long unnamed functions, so error reports show useful names.
- **Never swallow an error silently.** Every `catchError` shows or logs the error, or has a comment that says who does.
- **Say why, not what.** Comment each oddity that was kept from the old app, so nobody "repairs" it by accident.
- **Keep the way back to the old code.** The source comments on business rules let a developer compare old and new.
- **Build with hidden source maps:** `"sourceMap": { "scripts": true, "hidden": true }` in the production configuration. Keep the maps for your own team and do not publish them. Error reports can then be traced to real lines.

### Checked automatically

Copy `lint-template/eslint.config.js` into the new app, or write it as section 13.5 says. It rejects long and complex functions, nested `? :`, lines that exist only for a side effect, `any`, and all signal-based imports.

### Checked by a person: the hand-fix test

After the first screen and again at the end, a developer who did **not** take part gets one invented bug and no AI help. They must find the right file, fix it, and see a test turn green within 30 minutes. If they cannot, the code is not simple enough: change the code, and the guide.

---

## 9. Migrate: the working order

### 9.1 Before the first screen

1. Create the new project, with the lint rules from `lint-template/` and the old CSS. Build and lint must pass.
2. **Try the risky libraries first.** For each widget replacement in the app sheet, build a throwaway page and run the tests of its behaviours against it. Delete the page afterwards. If a behaviour cannot be done, stop and report: this is the moment to choose another library.
3. Build the shell: layout, menu, routes, guards, error handling, sign-in, and an empty page with the right title for every address.

### 9.2 For each screen, in the order of the app sheet

1. Read the old template, controller, services and the behaviour list of this screen.
2. Write the new files.
3. Build and lint.
4. Run the screen's tests on both apps, then its parity test.
5. Fix failures as section 11 says.
6. Take a screenshot of the screen, and of every dialog and popup, in both apps. Compare them.
7. Commit. Write the result and every choice in `MIGRATION_NOTES.md`.
8. Go on with the next screen. Do not wait for approval.

**A good order:** the shell, a simple list, a simple form, the hardest screen, then the rest. The hardest screen comes early enough to change the plan.

`MIGRATION_NOTES.md` also holds a table with the state of each screen. A long run can stop in the middle; the next run reads the table and continues there.

### 9.3 At the end

Run all functional and parity tests three times in a row. Go through the behaviour list once more, line by line.

---

## 10. Traps

Each of these compiles, and most do not fail a simple test.

### Data and requests

| Trap | What to do |
| --- | --- |
| Angular sends the text `undefined` or `null` for an empty parameter. AngularJS leaves it out | Add a parameter only when it has a value |
| AngularJS removes fields starting with `$$` before sending | Copy the data without them |
| `HttpClient` does nothing until someone subscribes, and sends again for each subscriber | Subscribe exactly once to a save; use `shareReplay(1)` for shared data |
| `new Date('2026-05-08')` is midnight in London, not where the user is | Build dates from year, month and day |
| AngularJS `orderBy` ignores upper and lower case | Compare in lower case |
| The old app used `$http` promises that could answer in the wrong order | `switchMap` for reading |

### Forms

| Trap | What to do |
| --- | --- |
| AngularJS trims text before it checks and saves it | Trim in the validator and before saving |
| AngularJS sets an invalid field to `undefined`; Angular keeps the text | Check `form.valid` before using a value |
| `required` on an old field also told screen readers | With `Validators.required`, add `aria-required="true"` |
| Dropdown values such as `string:7` (AngularJS) or `0: 7` (`[ngValue]`) | Use `[value]` with plain values |

### Screen

| Trap | What to do |
| --- | --- |
| Angular removes the white space between tags, so buttons and labels touch | `"preserveWhitespaces": true` in `angularCompilerOptions` |
| Component elements are `display: inline` | Give them `display: block` where the layout needs it |
| `replace: true` directives left no element of their own; a component always does | Check the CSS selectors that expect a direct child |
| Bootstrap 3 makes 1rem 10px, so Angular Material text is tiny | Set Material's text sizes in px |
| The old plugin put a backdrop on `<body>` that could outlive its screen | CDK dialogs close on navigation; test Back while a dialog is open |
| Material ignores Escape while a popup is still opening | Turn its animations off if the old popup opened at once |

### Navigation and storage

| Trap | What to do |
| --- | --- |
| Angular reuses a component when only the ID in the address changes | Listen to `paramMap`; do not read it once |
| Guards run before resolvers | The guard waits for the data it needs |
| Changing a query parameter does not create the screen again | Listen to `queryParamMap` |
| The old library saved settings in its own format | Read the old format too, and serve the new app from the same address: the browser stores settings per address |

---

## 11. When a test fails

| Old app | New app | Meaning | Action |
| --- | --- | --- | --- |
| Pass | Pass | Good | Continue when parity passes too |
| Pass | Fail | The new code is wrong | Fix the new code, never the test |
| Fail | Fail | The test or the environment is broken | Stop and report |
| Fail | Pass | The old app or its data is broken | Stop and report |

- **Three failed attempts on the same test:** stop work on that screen, write down what you tried, continue with the next screen and report it at the end.
- **Missing behaviour that no test covers:** first write the test, see it pass on the old app and fail on the new one, then fix the code. Adding a test is allowed in step 3; changing one is not.
- **Log every fix** in `MIGRATION_NOTES.md`: test, what was visible, cause, fix.

---

## 12. Done means

- [ ] Build and lint are clean.
- [ ] All functional tests pass on both apps, three times in a row, and no existing test was changed.
- [ ] All parity tests pass.
- [ ] Every behaviour ID is ticked in the app sheet.
- [ ] A person has compared screenshots of every screen, dialog and popup.
- [ ] A person who uses the old app every day has tried the new one.
- [ ] Every remaining difference is in the app sheet, with the name of the person who accepted it.
- [ ] A developer who did not take part has passed the hand-fix test (section 8).
- [ ] `MIGRATION_NOTES.md` is complete, and an engineer has reviewed the code.

---

## 13. Helper files

The kit can come with ready-made helper files, or as Markdown only. **If a file below is missing, the agent writes it, as described here,** in simple code that follows section 8. An engineer reviews it like any other code.

### 13.1 `tools/discover-angularjs.mjs`: list what the old app contains

A Node.js script without packages. It takes the folder of the old app, only reads files, and prints a Markdown report. It skips libraries, build results and minified files, and names the folders it skipped. The report lists:

- library versions, and the scripts the pages load
- modules, routes and states, controllers, services, directives, components and filters, each with its file
- widgets that bring their own behaviour: grids, date pickers, dialogs, `data-toggle`, `uib-*`, typeahead, file upload, charts
- points to check by hand: `$rootScope` events, `$watch`, `$timeout`, direct jQuery, interceptors, browser storage, changed library templates, HTML written by code, keyboard handlers, translations

### 13.2 `e2e/playwright.config.ts`: one set of tests, two apps

Three projects: `old`, `new` and `parity`. The tests are the same; only the address differs, and it comes from the environment variables `OLD_APP_URL` and `NEW_APP_URL`. One worker, no retries, a fixed time zone and language, and a trace when a test fails.

### 13.3 `e2e/compare-apps.ts`: do the same steps in both apps and compare

For each app it opens a fresh browser window, fixes the clock, prepares the data, does the steps, and records three things:

1. **The screen,** as the accessibility outline (`ariaSnapshot`) of the main area. Data grids are hidden from it, because two grid libraries never build the same outline.
2. **The rows of the grids,** as text with spaces evened out.
3. **The API requests:** method, path, parameters and data, with parameters and fields in alphabetical order. Fields that always differ, such as a time stamp, are left out. The list is sorted, because requests sent together leave in a random order.

All three must be equal.

### 13.4 `e2e/replay-api.ts`: answer from a recording

Only for test data of kind C (section 5.3). It reads a recording made on the old app with Playwright's `routeFromHAR` (`update: true`, `updateContent: 'embed'`) and answers requests from it. It compares method, path, sorted parameters and data, but not the server address: the two apps run on different addresses. The same request recorded several times is answered in the order of the recording. An unknown request is logged and refused.

Do not use `routeFromHAR` for the replay itself. It needs exactly the same address, and the two apps differ in server address and order of parameters.

### 13.5 `eslint.config.js` of the new app: keep the code simple

The recommended rules of ESLint, typescript-eslint and angular-eslint, plus:

- complexity at most 10, nesting at most 3, functions at most 60 lines, files at most 300 lines
- no nested `? :`, no comma expressions, no changing of parameters, no lines that only have a side effect
- no `any`, no unused variables
- imports refused: `signal`, `computed`, `effect`, `linkedSignal`, `resource`, `input`, `output`, `model`, `toSignal`, `toObservable`, `rxResource`, `httpResource` and `@angular/forms/signals`
- switched off: the rules that ask for `inject()` and for OnPush
