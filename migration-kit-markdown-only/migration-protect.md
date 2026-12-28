---
name: migration-protect
description: Step 2 of an AngularJS to Angular migration. Writes Playwright tests from the behaviour list and proves them on the old application. Writes no Angular code.
argument-hint: "optional: extra instructions, for one screen or more"
disable-model-invocation: true
---

# Write tests that protect the old behaviour

Your result is a set of Playwright tests that pass on the **old** app. Do not write any part of the new app.

**Generate the tests for all screens in this one run.** Do not ask for instructions per screen and do not wait between screens. If the run stops in the middle, the next run continues with the first behaviour that has no test in the app sheet.

**Extra instructions are optional.** If the developer or tester gives some, behind the command or in section 6 of the brief, follow them **in addition**: add new behaviours to the app sheet and write their tests. Keep the existing tests. If there are none, do not ask for them. When gate 2 was signed already, prove the new tests on the old app and ask for a new signature.

1. Read `docs/migration/MIGRATION_GUIDE.md`, above all section 5, and `docs/migration/APP_SHEET.md`.
2. If gate 1 in the app sheet is not signed, stop and say so.
3. Set up `e2e/` from the files in `e2e-templates/`. If they are missing, write them as sections 13.2 to 13.4 of the guide say. Set up the test data in the way the app sheet names.
4. For each screen, in the order of the app sheet:
   - Give each behaviour marked **Key** several tests: the normal case, the limits and the failures.
   - Write one test for each other line of the behaviour list, with its ID in the name and the screen's tag.
   - Include the behaviours that come from libraries, and the failures: server error, slow answer, double click.
   - Write one parity test for the screen.
   - Run the tests on the old app. If a test fails, find out what the old app really does. The old app is right.
   - Write the test name next to the behaviour in the app sheet.
5. The only change allowed in the old app is adding a `data-testid`. List each one in `docs/migration/MIGRATION_NOTES.md`.
6. Prove the tests, as section 5.4 of the guide says:
   - All pass three times in a row on the old app.
   - Parity passes with the old app on both sides.
   - In a **copy** of the old app, break a rule, a message and a request, one at a time. Show which test catches each.

Finish with a summary that fits on one screen, for people who will not read every test: each key functionality with its tests in one plain sentence, the number of behaviours and tests, behaviours without a test and why, and the result of the three deliberate breaks. Then stop. People review and sign gate 2.
