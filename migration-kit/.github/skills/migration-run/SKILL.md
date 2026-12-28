---
name: migration-run
description: Step 3 of an AngularJS to Angular migration. Migrates all screens in one run, tests both applications and fixes the new code until they behave the same.
argument-hint: nothing for a full run, or a screen tag
disable-model-invocation: true
---

# Migrate the application

Your result is the new app, with every test passing on both apps.

**Before you start**

1. Read `docs/migration/MIGRATION_GUIDE.md` and `docs/migration/APP_SHEET.md` completely. The app sheet wins if they disagree.
2. If gate 1 or gate 2 is not signed, stop and say so.
3. Read `docs/migration/MIGRATION_NOTES.md` if it exists. If it shows finished screens, continue with the first unfinished one.
4. If `lint-template/` is missing, write the lint rules as section 13.5 of the guide says.
5. If the app sheet names a reference app, read one component, one form and one service there and match their style.
6. Run all tests on the old app. If any fails, stop and say so.

**The code you write** must be understood and fixed by hand by a developer who has never seen it, during a production incident, without you. Section 1 ("The code we want") and section 8 of the guide are requirements, not advice. Before each commit, read your own files once as that developer: rename what is unclear, split what is long, and remove what is clever. Do not use signals or other new features, and do not optimise.

**The work.** Follow section 9 of the guide: set up the project, try the risky libraries, build the shell, then migrate each screen in the order of the app sheet. Do not wait for approval between screens. After each screen:

1. Build and lint.
2. Run the screen's tests on both apps, and its parity test.
3. Fix only "old passes, new fails". For the other cases, follow section 11.
4. Compare screenshots of the screen and its dialogs in both apps, and tick its behaviours in the app sheet. Tick only what you have seen working.
5. Commit locally. Do not push.
6. Update the table of screens in `docs/migration/MIGRATION_NOTES.md`, and log fixes and choices there.

**Never**

- change an existing test, or the old app
- add a library that the app sheet does not allow
- use a signal-based feature, or switch off a lint rule to make lint pass
- optimise for speed without a measured problem in the app sheet
- say that something works when you have not run it

**Stop and report when** the environment is broken, a behaviour is impossible with the chosen library, or a decision is missing. For a single test that fails three times, note it and continue with the next screen.

**At the end** run everything three times and go through "Done means" in section 12. Report: test results on both apps, fixes, choices the guide did not cover, remaining differences, and what a person should review first. Report failures as plainly as successes.
