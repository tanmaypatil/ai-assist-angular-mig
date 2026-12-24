# Team guidelines checklist

Use this on every pull request of the migrated Angular 22 app. Each item is a yes or no a reviewer can check in the code. Items marked *Proposed* wait for the decision register. (Copy of the "Team checklist" tab in the plan doc, 23 Dec 2026.)

## 1. Behaviour stays the same

- [ ] Route URLs, `data-testid` values, labels, visible messages, ARIA roles and API request bodies are unchanged.
- [ ] No redesign, behaviour change or bug fix. A suspected bug is written in `MIGRATION_NOTES.md` and left as it is.
- [ ] No test was edited to make it pass.
- [ ] Dropdown option values stay plain (`E1001`), exactly as in the legacy app.
- [ ] Dates use the explicit format `dd MMM yyyy`, with no timezone argument.

## 2. Scope

- [ ] Only the files the screen plan lists. No new libraries, shared abstractions or performance work.
- [ ] The Bootstrap 3 stylesheet is unchanged.
- [ ] TypeScript strict mode passes, with `Employee` and `LeaveRequest` interfaces.

## 3. Angular patterns

- [ ] Every component sets `changeDetection: ChangeDetectionStrategy.Eager` explicitly. Without it, Angular 22 applies OnPush and plain fields stop refreshing the screen.
- [ ] zone.js stays, as in the Holiday app.
- [ ] Templates use `@if`, `@for` (with `track`) and `@switch`; no `*ngIf` or `*ngFor`.
- [ ] Classes and styles use `[class.x]` and `[style.x]` bindings; no `ngClass` or `ngStyle`, as Angular's style guide recommends.
- [ ] Forms are reactive forms (`FormGroup`, `Validators`); no Signal Forms.
- [ ] Data comes from services using `HttpClient` that return Observables; no `httpResource` or `resource`.
- [ ] Services use `@Injectable({ providedIn: 'root' })`, as in the Holiday app. Since Angular 22.1, `ng generate service` writes `@Service()` instead: change it back.
- [ ] Component state is plain class fields; no signal stores or `effect()` chains.
- [ ] Nothing Angular has deprecated. When unsure, the older, more widely known option.

## 4. Subscriptions (decided 23 Dec 2026)

- [ ] Every `subscribe()` that reads data uses `takeUntilDestroyed()`, or is replaced by the `async` pipe in the template.
- [ ] A `subscribe()` that **saves** has no `takeUntilDestroyed()`: a save must finish even if the user leaves the screen. A comment says so.
- [ ] `takeUntilDestroyed()` is called in the constructor or a field initialiser. Inside `ngOnInit`, it is given an injected `DestroyRef`.
- [ ] No `takeUntil(destroy$)` with a `Subject` and `ngOnDestroy` in new code, even though the Holiday app uses it.

## 5. Business rules

- [ ] Rules live as plain named functions in one `leave.rules.ts`. Components call them and never repeat them.
- [ ] Each rule has a one-line comment naming its legacy source, for example `// from leave-rules.service.js: isWeekend`.
- [ ] Every legacy rule is carried over, including the weekday rule: From and To must both be weekdays.

## 6. Readability: no tricks

- [ ] No tricks: no line whose only purpose is a side effect, no clever one-liners. Named steps with comments instead.
- [ ] One component per legacy screen. Components under about 200 lines, templates under about 100.
- [ ] Legacy domain names kept: `LeaveRequest`, `workingDays`, `approve()`.
- [ ] No generic base classes, custom RxJS operators or helpers the guide doesn't name. Two duplicated lines beat an abstraction nobody can find.
- [ ] Explicit types on public members; no `any`.
- [ ] Template expressions only read data; they never change it.
- [ ] Page titles come from the route's `data.title`.
- [ ] No AngularJS leftovers: nothing like `$apply` or `$timeout`, and no `setTimeout` to wait for the screen.

## 7. Done means

- [ ] `ng build` is clean.
- [ ] Lint is clean with the Holiday app's lint config: complexity 10 or less, no unused imports, no `any`.
- [ ] Every functional test for the screen passes on both apps, with no test edits.
- [ ] Parity tests pass (`npm run test:parity`).

## Decisions still open

These rows are *Proposed*. The plan and the Holiday app disagree, so the decision register settles them before the guide is written.

| Decision | Holiday app today | Plan proposes | Automated migration to move later |
| --- | --- | --- | --- |
| Components | NgModules, `bootstrapModule` | Standalone, `bootstrapApplication` | Yes: Standalone, then CommonModule to standalone imports |
| Dependency injection | Constructor injection | `inject()` in the concept map | Yes: inject() function |
| Guards and interceptors | Class-based | Functional guard in the concept map | No: changed by hand |
| Route loading | Eager | `loadComponent` in the concept map; eager in D11 | Yes: Lazy-loaded routes |
| Inputs and outputs | `@Input` / `@Output` | Same as Holiday | Yes: input() and output(), if signals are adopted later |

Angular provides official automated migrations for four of these five rows ([angular.dev migrations](https://angular.dev/reference/migrations)). Keeping the Holiday app's style now is therefore low risk: moving later is a schematic run, not a hand rewrite.
