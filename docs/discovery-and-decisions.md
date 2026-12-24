# Discovery questionnaire and decision register

alsoBefore the agent writes the migration guide, it needs two things: what is in developers’ heads, and what the Holiday app actually does today. This tab collects both, then turns them into a register of decisions that developers keep or change, row by row.

**Guiding rule.** Keep what the Holiday app does today. Use an Angular 22 feature only when the current choice is deprecated or unsupported in v22, or when developers choose to change it in the register. No architecture change for its own sake.

## Part 1: Questions for the team

Run it as a 45-minute session or a shared form. Invite legacy developers, Holiday app developers, support and on-call engineers, QA and the product owner. Every answer must land in a named section of the guide; the agent reports any answer it could not place.

| ID | Area | Question | Answer goes into |
| --- | --- | --- | --- |
| Q1 | Behaviour | Which business rules live only in code or in people’s heads (half-days, holidays, weekends, carry-over)? | Screen plan: quirks to keep |
| Q2 | Behaviour | Which known bugs do users rely on, and must stay as they are? | Screen plan: quirks to keep |
| Q3 | Behaviour | Which screens or flows break most often in production, and why? | Test inventory; Risks |
| Q4 | Behaviour | What do users do that tests may not cover: keyboard use, Back button, bookmarked URLs, printing? | Test inventory |
| Q5 | Behaviour | Which roles or data cases are missing from the seed (supervisor of supervisors, part-timers)? | Seed data |
| Q6 | Architecture | How does the Holiday app handle change detection, and has anyone hit a screen that did not refresh? | Decision D3 |
| Q7 | Architecture | Where does component state live: plain fields, services with BehaviorSubject, signals? | Decision D5 |
| Q8 | Architecture | How are forms built and validated, and how are errors shown? | Decision D6 |
| Q9 | Architecture | How do services call the API, and handle errors and loading states? | Decision D7; Conventions |
| Q10 | Architecture | What changed in each upgrade from 15 to 22, and what was deliberately left alone? | Decisions; Conventions |
| Q11 | Architecture | What in the Holiday app should not be copied? | Conventions: exclusions |
| Q12 | Support | When debugging a production issue, what do you look at first? | Readability |
| Q13 | Support | Which errors must be logged or reported, and where? | Hard rules |
| Q14 | Support | What made the AngularJS code hard to support that we must not repeat? | Readability |
| Q15 | Testing | Which test data or environments are hard to reproduce? | Seed data; isolated backends |
| Q16 | Testing | Which browsers and screen sizes must work? | Playwright projects |
| Q17 | Testing | What would make you distrust a green test run? | Exit gates |
| Q18 | Everyone | What do you expect to break first? | New tests in Phase 2 |
| Q19 | Legacy stack | Which router does the app use? How many states, named views and `$stateChangeStart` hooks? | Decision D16; Screen plan |
| Q20 | Legacy stack | Which ui-grid features does each screen use, and which screens need tree, grouping or Excel export? | Decision D17 |
| Q21 | Legacy stack | Is `bootstrap.min.js` loaded? How many `.modal()` calls, `data-toggle` attributes and `uib-*` widgets are there? | Decision D18 |
| Q22 | Legacy stack | Where is jQuery used directly, and which jQuery plugins? | Decision D19 |

## Part 2: Ask the application

Two simple techniques show the Angular choices an app has actually made: read the code with a script, and inspect the running app in the browser. Run both on the Holiday app; run the browser checks on the legacy app too.

### Code check script

The agent runs this against the Holiday app and copies the output into the register’s “Holiday app today” column. Mixed counts (some OnPush, some Default) are themselves a finding: the register must pick one.

```bash
#!/usr/bin/env bash
# Usage: ./discover-angular.sh path/to/holiday-app
cd "${1:-.}" || exit 1
files() { grep -rlE "$1" src --include="$2" 2>/dev/null | wc -l | tr -d ' '; }
hits()  { grep -rhoE "$1" src --include="$2" 2>/dev/null | wc -l | tr -d ' '; }

echo "Angular version:        $(node -p "require('./package.json').dependencies['@angular/core']")"
echo "Components:             $(files '@Component' '*.ts')"
echo "  set to OnPush:        $(files 'ChangeDetectionStrategy.OnPush' '*.ts')"
echo "  set to Default/Eager: $(files 'ChangeDetectionStrategy.(Default|Eager)' '*.ts')"
echo "zone.js in build:       $(grep -qs zone.js angular.json && echo yes || echo no)"
echo "Zoneless provider:      $(files 'provideZonelessChangeDetection' '*.ts') files"
echo "NgModules:              $(files '@NgModule' '*.ts') files"
echo "Old *ngIf/*ngFor:       $(hits '\*ng(If|For|Switch)' '*.html')"
echo "New @if/@for:           $(hits '@(if|for|switch) *\(' '*.html')"
echo "signal() state:         $(hits '\bsignal(<[^>]*>)?\(' '*.ts')"
echo "BehaviorSubject:        $(hits 'BehaviorSubject' '*.ts')"
echo "async pipe:             $(hits '\| *async' '*.html')"
echo ".subscribe() calls:     $(hits '\.subscribe\(' '*.ts')"
echo "Reactive forms:         $(files 'FormGroup|FormBuilder' '*.ts') files"
echo "ngModel bindings:       $(hits 'ngModel' '*.html')"
echo "Signal Forms:           $(files '@angular/forms/signals' '*.ts') files"
echo "httpResource/resource:  $(hits '(httpResource|\bresource)\(' '*.ts')"
echo "@Input/@Output:         $(hits '@(Input|Output)\(' '*.ts')"
echo "input()/output():       $(hits '\b(input|output)(<[^>]*>)?\(' '*.ts')"
echo "Constructor injection:  $(hits 'constructor\((private|public|protected|readonly)' '*.ts')"
echo "inject():               $(hits '\binject\(' '*.ts')"
echo "Class guards:           $(hits 'implements +Can(Activate|Deactivate|Match)' '*.ts')"
echo "Functional guards:      $(hits 'Can(Activate|Deactivate|Match)Fn' '*.ts')"
echo "Lazy routes:            $(hits 'load(Component|Children)' '*.ts')"
echo "Test runner:            $(grep -oE '"(karma|jest|vitest)"' package.json | tr '\n' ' ')"
```

### Browser checks on the running app

Use a development build, where Angular’s `ng` debugging helpers are available in the DevTools console.

1. **Angular version:** `document.querySelector('[ng-version]')?.getAttribute('ng-version')`
2. **Is zone.js loaded?** `typeof Zone !== 'undefined'` returns `true` with zone.js.
3. **What does component state look like?** Select an element in the Elements panel, then run `ng.getComponent($0)`. Plain values mean plain fields; functions mean signals; objects with `subscribe` mean Observables.
4. **Which change detection applies? (the stale-screen test)** Run `ng.getComponent($0).someField = 'TEST'`, then click anywhere in the app. With Default change detection and zone.js, the screen shows TEST after the click. If it does not, the component is OnPush; `ng.applyChanges($0)` forces the refresh.
5. **Angular DevTools extension:** the component tree marks OnPush components, and the Profiler shows which components each change detection cycle checked.
6. **HTTP style:** in the Network panel, the Type column shows `fetch` or `xhr` for API calls.

## Part 3: Decision register

The agent fills the “Holiday app today” and “Proposed” columns from the team answers and the checks above, following the guiding rule. Developers then pick a value in the last column for every row. A Change needs a one-line reason in a comment on that row and the tech lead’s sign-off. The approved register becomes the Decisions section of the migration guide, and the agent follows it exactly.

The values below assume a simple app upgraded from Angular 15 to 22; the discovery checks confirm or correct them.

| ID | Decision | Options | Holiday app today | Proposed, and why | Developer decision |
| --- | --- | --- | --- | --- | --- |
| D1 | Component style | Standalone; NgModule | Probably mixed | Standalone: what the v22 CLI generates, less boilerplate, not a v22-only feature | **NgModule**, as in the Holiday app (Tanmay, 25 Dec) |
| D2 | Template syntax | `@if` / `@for`; `*ngIf` / `*ngFor` | Probably `*ngIf` | `@if` / `@for`: the old directives are deprecated |  |
| D3 | Change detection | Eager (formerly Default), set explicitly; OnPush | Probably Default | Eager: matches Holiday; plain fields always refresh |  |
| D4 | Zone | zone.js; zoneless | Probably zone.js | zone.js: matches Holiday; zoneless would also force D3 and D5 changes |  |
| D5 | Component state | Plain fields; BehaviorSubject services; signals | Probably plain fields and BehaviorSubject | Same as Holiday: familiar and safe with D3 and D4 |  |
| D6 | Forms | Reactive; template-driven; Signal Forms | Probably reactive | Reactive: matches Holiday; Signal Forms only stable since v22 |  |
| D7 | Data loading | HttpClient with Observables; `httpResource` | Probably HttpClient | HttpClient with Observables: matches Holiday |  |
| D8 | Inputs and outputs | `@Input` / `@Output`; `input()` / `output()` | Probably decorators | Decorators: matches Holiday, not deprecated |  |
| D9 | Dependency injection | Constructor; `inject()` | Probably constructor | Same as Holiday |  |
| D10 | Route guards | Class-based; functional | To detect | Same as Holiday |  |
| D11 | Route loading | Eager; lazy `loadComponent` | To detect | Same as Holiday; eager is fine for four screens |  |
| D12 | HTTP backend | Fetch (v22 default); XHR | XHR before the v22 upgrade | Keep the v22 default: no code impact for this app |  |
| D13 | Unit test runner | Same as Holiday | To detect | Same as Holiday; Playwright is the migration gate |  |
| D14 | Styling | Bootstrap 3 CSS as is; upgrade | Not applicable | Keep as is; a styling upgrade is a separate change |  |
| D15 | Subscription cleanup | `takeUntil(destroy$)` with `ngOnDestroy`; `takeUntilDestroyed()`; `async` pipe | `takeUntil(destroy$)` in 3 components | `takeUntilDestroyed()` or the `async` pipe: stable, nothing to forget | Change from Holiday: `takeUntilDestroyed()` or `async` pipe (Tanmay, 23 Dec 2026) |
| D16 | Router | Angular Router; UI-Router for Angular | Angular Router | Angular Router with hash URLs (`withHashLocation()`): matches Holiday, no extra library, bookmarks keep working |Agreed: Angular Router with hash URLs (Tanmay, 25 Dec 2026) |
| D17 | Data grid | AG Grid Community; AG Grid Enterprise (paid); Angular CDK or Material table, hand-built; PrimeNG | None | AG Grid Community for worklists and editing, plus the Angular CDK tree for the organisation tree, because AG Grid's tree data needs the paid edition |Agreed: AG Grid Community, plus the Angular CDK tree (Tanmay, 25 Dec 2026) |
| D18 | Bootstrap 3 widgets | Keep Bootstrap 3 CSS with Angular CDK; move to Bootstrap 5 with ngx-bootstrap | Bootstrap 3 CSS, no widgets | Keep Bootstrap 3 CSS; CDK dialog and accordion; a plain field for collapse. Date picker: short trial first |Agreed: keep Bootstrap 3 CSS; Angular CDK dialog and accordion; date picker trial first (Tanmay, 25 Dec 2026) |
| D19 | jQuery | Remove; keep as a bridge | None | Remove: every use has an Angular replacement |Agreed: remove jQuery (Tanmay, 25 Dec 2026) |

## Part 4: Prompt for the discovery step

This runs before Phase 4, as its own step. The agent writes no migration code here.

```markdown
Read docs/discovery/team-answers.md and the output of ./discover-angular.sh ../holiday-app.
Fill the decision register in docs/MIGRATION_GUIDE.md. For each decision, record what the
Holiday app does today (with the counts), propose a choice, and give one line of reasoning.
Rule: propose what the Holiday app does today unless it is deprecated or unsupported in
Angular 22. Never propose a pattern only because it is newer.
Then list every team answer you could not place in a guide section, and every question
the answers leave open. Do not write any migration code.
```
