# ai-assist-angular-mig

AI-assisted migration of an AngularJS 1.8 app to Angular 22.

The exercise: build a small, deliberately classic AngularJS leave-management app, freeze its behaviour with Playwright tests, then migrate it to Angular 22 with one prompt and a written migration guide, testing both apps side by side throughout.

## Status

| Phase | What | Status |
| --- | --- | --- |
| 1 | Legacy AngularJS app and mock APIs | Done |
| 2 | Playwright suite against the legacy app | Next |
| 3 | Pre-work: discovery, decision register, migration guide | Planned |
| 4 | Migration with both apps under test | Planned |
| 5 | Verify, compare, measure | Planned |
| 6 | Recorded demo video | Planned (last step) |

## Run it locally

Needs Node.js 22.

```bash
npm install
npm run start:legacy      # API on :3001 and the app on http://localhost:8080
```

Pick who you are in the "Signed in as" box at the top right:

| User | Role | Good for |
| --- | --- | --- |
| Priya Sharma (E1003) | Employee, Platform team | Apply for leave; has 12 requests, so "My requests" has 3 pages |
| Anita Rao (E1001) | Supervisor, Platform team | Approvals: 14 pending requests |
| Vikram Mehta (E1002) | Supervisor, Payments team | Approvals: 13 pending requests |

The sample data covers February to April 2026, and the tests fix "today" at 2 March 2026. Opened on a real date, the calendar starts on the current month: use Previous to go back to March 2026.

Reset the data at any time: `curl -X POST http://localhost:3001/reset`. Every API restart also starts from the seed.

## Repository layout

```
api/            Mock REST API (json-server): seed.json, server.js with POST /reset
legacy-app/     The AngularJS 1.8 app: plain script tags, no build step
tools/          make-seed.js (regenerates api/seed.json), static-server.js (serves an app and
                forwards /api to its own API), smoke-check.js (Phase 1 click-through check)
docs/           migration-plan.md, discovery-and-decisions.md, flyio-deployment-and-demo.md,
                legacy-walkthrough.md (technical walkthrough of the legacy app)
```

### Isolated backends

Each app gets its own API instance from the same seed, so tests on one app can never change the other app's data:

| App | App URL | Its API |
| --- | --- | --- |
| Legacy | http://localhost:8080 | http://localhost:3001 (`npm run api:legacy`) |
| Modern (Phase 4) | http://localhost:4200 | http://localhost:3002 (`npm run api:modern`) |

Both apps call a relative `/api` path; the server in front of each app forwards it to that app's API (`tools/static-server.js` locally, nginx on Fly.io).

## Smoke check

A quick scripted click-through of every screen and shared feature (52 checks), used to verify Phase 1. It is not the Phase 2 test suite.

```bash
npm run start:legacy &
npm i --no-save playwright-core
npm run smoke              # uses your installed Google Chrome; set CHROME_PATH to use another
```
