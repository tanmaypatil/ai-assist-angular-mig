# Migration kit, Markdown only

Seven text files, no scripts. Copilot writes the small helper files itself, from section 13 of the guide.

## 1. Put the files in place

In your project, on a new branch. Create the folders if they do not exist. Do not overwrite existing files.

| This file | Goes to |
| --- | --- |
| `MIGRATION_GUIDE.md` | `docs/migration/MIGRATION_GUIDE.md` |
| `APP_BRIEF.md` | `docs/migration/APP_BRIEF.md` |
| `APP_SHEET.md` | `docs/migration/APP_SHEET.md` |
| `migration-discover.md` | `.github/skills/migration-discover/SKILL.md` |
| `migration-protect.md` | `.github/skills/migration-protect/SKILL.md` |
| `migration-run.md` | `.github/skills/migration-run/SKILL.md` |

The last three must be renamed to `SKILL.md`, exactly like that. The folder name becomes the command.

## 2. Use it

1. Fill in `docs/migration/APP_BRIEF.md`. One page.
2. Open the project in VS Code, open Copilot Chat and choose **Agent**.
3. Type `/migration-discover`. Look at the script it writes before you allow it to run: it may only read files. Answer the open questions, review the app sheet and sign gate 1.
4. In a **new chat**, type `/migration-protect`. Read its summary and sign gate 2.
5. In a **new chat**, type `/migration-run`.

If the commands do not appear, type: "Read and follow .github/skills/migration-discover/SKILL.md".

If a run stops in the middle, start a new chat and type the same command again.

## 3. You need

- Node.js, and Copilot with agent mode allowed by your organisation.
- From step 4: Playwright with its browser, and the old app running with test data that can be reset or recorded.
