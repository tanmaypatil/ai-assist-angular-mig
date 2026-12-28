# AngularJS to Angular migration kit

For GitHub Copilot. One guide, one sheet to fill in, three commands.

| File | For |
| --- | --- |
| `docs/migration/MIGRATION_GUIDE.md` | The rules and patterns the agent follows. The same for every application |
| `docs/migration/APP_SHEET.md` | Everything about your application. Starts empty |
| `.github/skills/` | The three commands |
| `e2e-templates/` | Playwright setup: two apps, side-by-side comparison, recorded answers |
| `lint-template/` | Lint rules that keep the new code simple: no signals, no long or clever functions |
| `tools/discover-angularjs.mjs` | Lists what the old application consists of. Reads only |
| `MIGRATION_GUIDE.html` | The guide for people. Open it in a browser |

## Use it

1. Copy the content of this folder into the root of your repository, on a new branch. If `docs/` or `.github/` exist already, merge the folders.
2. Open the repository in VS Code, open Copilot Chat and choose **Agent**.
3. Type `/migration-discover path/to/old-app`. Review the app sheet with the team and sign gate 1.
4. Start a **new chat**. Type `/migration-protect`. Review the tests and sign gate 2.
5. Start a **new chat**. Type `/migration-run`.
6. If a run stops in the middle, start a new chat and type `/migration-run` again. It continues from the notes.

A new chat for each step keeps the agent's memory free for the work.

## You need

- Node.js in a version your Angular version supports, and Playwright with its browser. Behind a company proxy, ask how to install these first.
- The old app running locally or in a test environment, with test data that can be reset or recorded.
- Copilot with agent mode and skills allowed by your organisation. If the commands do not appear, type: "Read and follow .github/skills/migration-discover/SKILL.md".
