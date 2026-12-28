---
name: migration-discover
description: Step 1 of an AngularJS to Angular migration. Reads the developer's one-page brief, the old application and its libraries and fills in docs/migration/APP_SHEET.md. Writes no application code.
disable-model-invocation: true
---

# Discover the old application

Your result is a complete `docs/migration/APP_SHEET.md`. Do not write application code or tests.

1. Read `docs/migration/MIGRATION_GUIDE.md` completely. Section 3 describes this step.
2. Read `docs/migration/APP_BRIEF.md`, written by a developer. If it is empty, ask for it and stop. It is short on purpose: do not ask the developer to describe screens. Find out everything the code can tell you yourself.
3. If `tools/discover-angularjs.mjs` is missing, write it as section 13.1 of the guide says. Then run `node tools/discover-angularjs.mjs <old app folder>` and save the result as `docs/migration/inventory.md`.
4. Read every file in the inventory: routes, controllers, services, directives, filters and templates. Do not guess from names.
5. For every widget library, read its source, templates and default options, in the version this app uses. List what it gives users for free, using the table in section 3.2 of the guide. **This is the part most often missed.**
6. Fill in every section of the app sheet:
   - The key functionality from the brief first, marked **Key** in the behaviour list.
   - One line in the behaviour list for each thing a user can do or see. Give its source.
   - Exact texts of messages and labels.
   - For each decision, the default, or a proposal with one line of reason. The team decides.
   - The screens in a sensible order of migration.
7. Write what you could not find out under "Open questions", with who could know it. Never fill a gap with a guess.
8. Check yourself: go through the inventory once more, and confirm that every route, controller, directive and widget appears in the app sheet.

Finish with a summary that fits on one screen: number of screens and behaviours, how each key functionality from the brief is covered, the three riskiest parts, and at most ten open questions, the most important first. Then stop. People review the sheet and sign gate 1.
