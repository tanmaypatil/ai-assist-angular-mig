# AngularJS to Angular migration kit

For GitHub Copilot. A developer writes one page about the application and types three commands. The agent generates the tests and the new application. Nobody writes prompts or tests screen by screen.

| File | For |
| --- | --- |
| `docs/migration/MIGRATION_GUIDE.md` | The rules and patterns the agent follows. The same for every application |
| `docs/migration/APP_BRIEF.md` | **The one page you write:** what the application is for and its key functionality |
| `docs/migration/APP_SHEET.md` | The full list of behaviours and decisions. The agent fills it in, you correct it |
| `.github/skills/` | The three commands |
| `e2e-templates/` | Playwright setup: two apps, side-by-side comparison, recorded answers |
| `lint-template/` | Lint rules that keep the new code simple: no signals, no long or clever functions |
| `tools/discover-angularjs.mjs` | Lists what the old application consists of. Reads only |
| `MIGRATION_GUIDE.html` | The same guide as a web page, for reading. Made from the Markdown file |

## Use it

1. Copy the content of this folder into the root of your repository, on a new branch. If `docs/` or `.github/` exist already, merge the folders.
2. Fill in `docs/migration/APP_BRIEF.md`. One page.
3. Open the repository in VS Code, open Copilot Chat and choose **Agent**.
4. Type `/migration-discover`. Answer its open questions, review the app sheet with the team and sign gate 1.
5. Start a **new chat**. Type `/migration-protect`. It generates all tests in one run. Read its summary and sign gate 2.
6. Start a **new chat**. Type `/migration-run`.
7. If a run stops in the middle, start a new chat and type the same command again. It continues where it stopped.

A new chat for each step keeps the agent's memory free for the work.

## You need

- Node.js in a version your Angular version supports, and Playwright with its browser. Behind a company proxy, ask how to install these first.
- The old app running locally or in a test environment, with test data that can be reset or recorded.
- Copilot with agent mode and skills allowed by your organisation. If the commands do not appear, type: "Read and follow .github/skills/migration-discover/SKILL.md".
