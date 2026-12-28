# App sheet: <APP NAME>

Everything about this one application. **The agent fills this in, not you.** You write only `APP_BRIEF.md`; then you correct and approve this sheet. `MIGRATION_GUIDE.md` holds the general rules. If the two disagree, this sheet wins.

**Status:** Draft. The agent starts step 2 only when gate 1 below is signed, and step 3 only when gate 2 is signed.

| Gate | Question | Approved by, date |
| --- | --- | --- |
| 1. After Discover | Is every behaviour listed? Are the decisions right? | |
| 2. After Protect | Does every behaviour have a test that passes on the old app? | |

## 1. Folders, addresses and commands

| What | Value |
| --- | --- |
| Old app folder | `<path>` |
| New app folder | `<path>` |
| Test folder | `e2e/` |
| Reference app to copy the style from | `<path>`, or none |
| Old app: address and start command | |
| New app: address and start command | |
| Build and lint commands | |
| Test users and roles (names only, never passwords) | |
| Users' time zone and language | |

## 2. Scope

- **Screens in this migration:**
- **Screens that stay behind, and why:**

## 3. Decisions

Defaults are in section 4 of the guide. List only what differs, and every widget library.

| ID | Decision | Choice | Reason | Decided by |
| --- | --- | --- | --- | --- |

**Libraries allowed in the new app:**

**Test data (guide, section 5.3):** A mock server, B test environment, or C recorded answers.

## 4. Screens

In the order of migration.

| Order | Screen | Address | Who may open it | Tag | Old files | New files |
| --- | --- | --- | --- | --- | --- | --- |

## 5. Behaviour list

One line for each thing a user can do or see. "Source" is the application's own code, the name of a library, or a person who told you.

| ID | Screen | Behaviour | Source | Test | Done in the new app |
| --- | --- | --- | --- | --- | --- |
| B-001 | | | | | |

## 6. Business rules

| Rule | Exact message, if any | Old file |
| --- | --- | --- |

## 7. API calls

| Screen or action | Method and address | Parameters and data | What happens on an error |
| --- | --- | --- | --- |

## 8. What the browser remembers

| Key | Format | Used for |
| --- | --- | --- |

## 9. Oddities to keep

Strange behaviour that must stay as it is.

## 10. Accepted differences

Nothing else may look or behave differently.

| Difference | Accepted by, date |
| --- | --- |

## 11. Open questions

| Question | For whom | Answer |
| --- | --- | --- |
