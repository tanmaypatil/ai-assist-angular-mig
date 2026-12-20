# Holiday Calendar (reference app)

A small Angular 22 app that plays the part of an existing app in the organisation. It is written the way a simple app looks after being upgraded release by release from Angular 15 to 22, and the AngularJS migration copies its style.

| Pattern | Where |
| --- | --- |
| NgModules, `bootstrapModule`, `standalone: false` | `app.module.ts`, `holidays/holidays.module.ts` |
| One newer standalone component, no change detection setting (so OnPush in v22) | `holidays/holiday-type-badge/` |
| `ChangeDetectionStrategy.Eager` (added by the v22 update) | Every older component |
| zone.js with `provideZoneChangeDetection` | `app.module.ts`, `angular.json` polyfills |
| Constructor injection, `@Injectable({ providedIn: 'root' })` | All services and components |
| `BehaviorSubject` state | `core/current-user.service.ts`, `core/error.service.ts` |
| Class-based interceptor via `withInterceptorsFromDi()` | `core/http-error.interceptor.ts` |
| Class-based guard (`implements CanActivate`) | `core/hr-admin.guard.ts` |
| Reactive forms with `FormBuilder` | `holidays/holiday-form/` |
| `@Input` / `@Output` + `EventEmitter` | `holidays/holiday-filter/` |
| `takeUntil(this.destroy$)` cleanup in `ngOnDestroy` | List and form components |
| `@if` / `@for` (migrated from `*ngIf` / `*ngFor` by the v20 update) | All templates |

Run it from the repository root with `npm run start:holiday` (API on :3010, app on http://localhost:4210).
