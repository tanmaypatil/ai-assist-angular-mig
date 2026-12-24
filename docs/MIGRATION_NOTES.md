# Migration notes

What happened when the leave app was migrated from AngularJS 1.4 to Angular 22 on 25 December 2026, using [MIGRATION_GUIDE.md](MIGRATION_GUIDE.md). Read this before you use the guide on another app.

## Result

| Check | Result |
| --- | --- |
| First build of the new app | No errors |
| Functional tests, first full run on the new app | 84 of 84 passed |
| Parity tests, first run | 5 of 7 passed; the 2 failures were 2 real differences |
| Side-by-side screenshots | 6 more differences, 1 of them lost behaviour |
| Final run: 86 tests, 3 times, on both apps | 516 of 516 passed (258 on each app) |
| Final run: 7 parity tests, 3 times | 21 of 21 passed |

**The tests alone would have shipped a wrong app.** They passed while "select all" was missing. Parity and the screenshots found what they did not check.

**Why the first run went so well:** the risky parts (grid, dialog, tree, date picker) were tried in a throwaway app first, where 4 problems were found and written into the guide. Do not expect this result without such a trial.

## Fixes

| # | Found by | Symptom | Cause | Fix |
| --- | --- | --- | --- | --- |
| 1 | Parity, `@approvals` | Approve and Reject buttons touch | Angular removes white space between tags | `preserveWhitespaces` in `tsconfig.json` |
| 2 | Parity, `@apply` | Screen readers no longer hear "required" | Reactive forms do not set the attribute | `aria-required="true"` on the four fields |
| 3 | Screenshots, then new test P9c | No "select all" box in the approvals grid | The legacy option `enableSelectAll` was missed, and no test covered it | `ApprovalSelectAllHeaderComponent` |
| 4 | Screenshots | Calendar filter panel has no box | `cdk-accordion-item` is an inline element | `display: block` |
| 5 | Screenshots | Dialogs open in the middle, on a lighter background | CDK's defaults differ from Bootstrap's | `.leave-dialog` and backdrop styles |
| 6 | Screenshots | Date popup text is tiny | Material uses `rem`; Bootstrap 3 makes that 10px | Text sizes in px |
| 7 | Screenshots | Grids: thin headings, no stripes, short filter boxes | AG Grid's default look | Theme settings in `constants.ts` |
| 8 | Screenshots | Close button of a dialog looks pressed | CDK focuses the first button | `autoFocus: 'dialog'` |

One mistake was in the test setup, not the app: with `--project=legacy --project=modern` on one line, the new app's servers did not start. Fixed in `playwright.config.ts`.

## Choices the guide did not cover

- **Expected errors:** a request can carry a list of expected error codes (`EXPECTED_ERRORS`, an `HttpContextToken`). It replaces the custom `expectedErrors` setting of `$http`, so an unknown employee ID shows no banner.
- **The guard waits for the current user itself,** because Angular runs guards before resolvers.
- **`shared/server-grid.ts`** holds the sorting and escaping that both server-side grids need.
- **`shared/trimmed-text.validator.ts`:** AngularJS trims text before it checks "required" and "at least 10 characters". Angular does not.
- **CSV and download link are written by hand** (`approvals.csv.ts`). AG Grid's export does not put quotes around the same values.
- **Recent actions are recorded one after the other** in a queue, so two quick actions cannot swap places.

## Differences that remain

| Difference | Status |
| --- | --- |
| Date popup is Angular Material's. It has no Today, Clear and Done buttons; to clear a date, delete the text | Accepted by Tanmay, 25 Dec |
| Tick boxes in the approvals grid are normal check boxes, not grey ticks | To confirm |
| Shift + click to select a range of rows (built into ui-grid) is gone | To confirm. No test covered it |
| Saved column widths of the legacy app are ignored once: the two grids store them differently | To confirm |

## Where the new code does not follow the guide

- `approvals.component.ts` is 290 lines; the guide says about 200. It holds paging, filters, saved columns, selection, export and approving. Splitting it is possible, but it would hide the order of a save across files.

- `apply.component.ts` (217 lines), `apply.component.html` (116) and `approval-cells.component.ts` are slightly over the limits too.
- The steps were written in one go and tested together, not one screen at a time with a commit after each. It worked because the patterns were already tried out. For a larger app, keep the screen-by-screen order.

## Suspected problem, copied as it was

- Bootstrap 3.3.7 has known security warnings (`npm audit`), and version 3 is no longer maintained. The new app uses only its CSS, not its JavaScript, where those warnings apply. Moving to a newer Bootstrap is a separate project (D18).

## For the next app

1. Budget more time for tests than for the migration. Here the tests existed; in a real app they usually do not.
2. Try the risky libraries first, and correct the guide.
3. Go through the options of every legacy grid and widget line by line. That is where behaviour hides.
4. Compare screenshots of every screen, dialog and popup before calling a screen done.
