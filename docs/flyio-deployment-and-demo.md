# Fly.io deployment and team demo

The whole exercise runs on five Fly.io apps: two public web apps the team opens side by side, two private APIs, and a runner started on demand that executes the tests and the migration. Each migrated screen arrives as a pull request with its test report.

## What runs where

| Fly app | Contents | Reachable from | Role |
| --- | --- | --- | --- |
| `leave-legacy` | nginx serving the AngularJS files; forwards `/api` to `leave-api-legacy` | Internet (HTTPS) | The old app, unchanged |
| `leave-modern` | nginx serving the `ng build` output; forwards `/api` to `leave-api-modern` | Internet (HTTPS) | The new app, redeployed after each merged screen |
| `leave-api-legacy` | Node, json-server, `/reset` | Private network only (Flycast) | Legacy app’s own data |
| `leave-api-modern` | Same image | Private network only (Flycast) | Modern app’s own data |
| `leave-runner` | Playwright image plus Node, Angular CLI, Claude Code, git and the GitHub CLI | Started per run, removed after | Runs tests and migration; serves the test report while it is up |

Two design choices keep this simple:

- **Both apps call a relative `/api` path.** The web server in front of each app forwards it to that app’s own API. The same build then works on a laptop (via a dev proxy) and on Fly.io, and the APIs never need a public address.
- **Migration runs are self-contained.** Inside the runner, both apps and both APIs start locally, exactly as on a laptop. Runs never touch the demo apps; the deployed apps are for people to look at and for a final check.

No object storage (such as Tigris) is needed. Reports are served by the runner while it is up and committed to the pull request branch.

## Step 0: Prerequisites

- [ ] Fly.io account, `flyctl` installed, `fly auth login`
- [ ] GitHub repo `leave-migration` with the Phase 1 layout, plus a token that can push branches and open pull requests
- [ ] Anthropic API key for Claude Code on the runner
- [ ] A region close to the team, for example Mumbai (`bom`)

## Step 1: Private APIs

Create each API with a private Flycast address instead of a public one, using a separate config file per app.

```bash
cd api
fly launch --name leave-api-legacy --flycast --no-deploy --region bom -c fly.legacy.toml
fly launch --name leave-api-modern --flycast --no-deploy --region bom -c fly.modern.toml
fly deploy -c fly.legacy.toml
fly deploy -c fly.modern.toml
```

```toml
# fly.legacy.toml (fly.modern.toml differs only in the app name)
app = "leave-api-legacy"
primary_region = "bom"

[http_service]
  internal_port = 3000          # server must listen on 0.0.0.0
  auto_stop_machines = "stop"
  auto_start_machines = true
  min_machines_running = 0      # no force_https: Flycast is plain HTTP
```

Other apps reach them at `http://leave-api-legacy.flycast` and `http://leave-api-modern.flycast`. Data returns to the seed whenever a machine restarts, which suits a demo.

**Demo data.** For the team demo, build the data around the current date when the API starts, so the calendar opens on a month full of leave. In the API's Dockerfile: `CMD node tools/make-seed.js --today today --out api/seed.demo.json && node api/server.js --port 3000 --db api/data/db.json --seed api/seed.demo.json`. Test runs inside the runner keep using the fixed test data.

## Step 2: Public web apps

```nginx
# nginx.legacy.conf (modern: same, pointing at leave-api-modern)
server {
  listen 8080;
  root /usr/share/nginx/html;
  location /api/ { proxy_pass http://leave-api-legacy.flycast/; }
  location /     { try_files $uri $uri/ /index.html; }   # deep links like /employees/E1003
}
```

```dockerfile
# legacy-app/Dockerfile
FROM nginx:alpine
COPY . /usr/share/nginx/html
COPY nginx.legacy.conf /etc/nginx/conf.d/default.conf
```

```dockerfile
# modern-app/Dockerfile
FROM node:22 AS build
WORKDIR /app
COPY . .
RUN npm ci && npx ng build
FROM nginx:alpine
COPY --from=build /app/dist/modern-app/browser /usr/share/nginx/html
COPY nginx.modern.conf /etc/nginx/conf.d/default.conf
```

```bash
cd legacy-app && fly launch --name leave-legacy --region bom --internal-port 8080 && cd ..
cd modern-app && fly launch --name leave-modern --region bom --internal-port 8080 && cd ..
```

Until the first screen is migrated, `leave-modern` serves a placeholder page.

## Step 3: The runner

```dockerfile
# runner/Dockerfile
FROM mcr.microsoft.com/playwright:<same version as e2e/package.json>-noble
RUN apt-get update && apt-get install -y gh git \
 && npm install -g @angular/cli@22 @anthropic-ai/claude-code
COPY run.sh /run.sh
ENTRYPOINT ["bash", "/run.sh"]
```

```bash
#!/usr/bin/env bash
# runner/run.sh   MODE = test-legacy | migrate | test-deployed
set -euo pipefail
git clone "https://x-access-token:${GITHUB_TOKEN}@github.com/<org>/leave-migration.git" repo && cd repo
npm ci --prefix e2e
case "$MODE" in
  test-legacy)
    npx playwright test --project=legacy --repeat-each=3 ;;
  migrate)
    git checkout -b "migrate/${SCREEN}"
    claude -p "$(cat docs/MIGRATION_PROMPT.md)
    Cloud run: migrate only the screen ${SCREEN}. Do not wait for an OK; the pull request review is the checkpoint."
    npx playwright test --grep "@${SCREEN}" || true
    git add -A && git commit -m "Migrate ${SCREEN}" && git push -u origin "migrate/${SCREEN}"
    gh pr create --fill --body-file docs/MIGRATION_NOTES.md ;;
  test-deployed)
    LEGACY_URL=https://leave-legacy.fly.dev MODERN_URL=https://leave-modern.fly.dev npx playwright test ;;
esac
npx playwright show-report --host 0.0.0.0 --port 9323   # report stays up until you stop the machine
```

```bash
fly apps create leave-runner
fly secrets set -a leave-runner ANTHROPIC_API_KEY=... GITHUB_TOKEN=...
fly machine run . -a leave-runner --dockerfile runner/Dockerfile --rm \
  --vm-memory 4096 --env MODE=migrate --env SCREEN=search --port 443:9323/tcp:tls:http
```

Check the exact Claude Code permission flags for unattended runs, and the `fly machine run` port syntax, against their current `--help` before the demo. Stop the runner with `fly machine stop`; `--rm` then removes it.

## Step 4: Demo script for the team

1. Open `leave-legacy.fly.dev` and `leave-modern.fly.dev` side by side.
2. Walk through the plan and the decision register in this doc.
3. Run `MODE=test-legacy`; open the report: every test green, three times.
4. Start `MODE=migrate SCREEN=search` live. A screen can take a while, so for the session run Search live and show earlier runs of the other screens.
5. Open the pull request: the diff, the fixes logged in `MIGRATION_NOTES.md`, and the report with both apps green.
6. Merge, run `fly deploy` in `modern-app`, refresh `leave-modern.fly.dev`: Search now works there.
7. Run `MODE=test-deployed` against both live apps, then close with the Phase 5 numbers.

## Step 5: Running costs and clean-up

Machines stop when idle, so cost between sessions is low. When the exercise is over and the video in Step 6 is recorded, run `fly apps destroy` for all five apps.

Tests reset the APIs, so ask the team not to edit data in the demo apps while a run is going.

## Step 6: Record the demo video (final step)

Record at home, on a network where Fly.io works, so colleagues who cannot reach it still see the real run. Aim for 12 to 15 minutes, with your voice throughout and your webcam in a corner.

**Tools.** Any screen recorder that captures voice and webcam works: OBS Studio (free), Loom, or Microsoft Clipchamp if you will edit inside the Microsoft ecosystem. Export as MP4 at 1080p.

**Chapters**

| # | Chapter | Length | What is on screen |
| --- | --- | --- | --- |
| 1 | Why we are doing this | 1 min | You on camera: the problem, the concern about one-shot, what you will show |
| 2 | The old app | 2 min | `leave-legacy.fly.dev`: left menu, breadcrumbs, pagination, links, recent actions |
| 3 | Pre-work | 3 min | Migration guide, decision register (show the change detection row), questionnaire |
| 4 | Tests on the old app | 2 min | `MODE=test-legacy` run and the green report; one parity test explained |
| 5 | The migration run | 4 min | `MODE=migrate SCREEN=search`: agent restating the plan, tests on both apps, a failure and its fix |
| 6 | Review and deploy | 2 min | The pull request diff, `MIGRATION_NOTES.md`, merge, `fly deploy`, Search working on `leave-modern` |
| 7 | Results and the ask | 1 to 2 min | Phase 5 numbers; what you need from the team |

**Recording tips**

- Record each chapter separately, so a bad take costs one chapter, not the whole video.
- Use real runs only. Speed up waiting time, but label it on screen (“sped up 8x”). Sceptics will trust a visible failure-and-fix more than a perfect run.
- Hide secrets: never show `fly secrets`, `.env` files or tokens in the terminal or browser.
- Large terminal font, notifications off, browser zoom at 125%.
- Keep talking points on a card, not a script you read.
- Add a chapter list to the video description so people can jump to chapters 5 and 6.

## Sources

- [Run private applications with Flycast](https://fly.io/docs/blueprints/private-applications-flycast/)
- [Flycast](https://fly.io/docs/networking/flycast/)
- [Autostart internal apps](https://fly.io/docs/blueprints/autostart-internal-apps/)
- [App services](https://fly.io/docs/networking/app-services/)
- [fly machine run reference](https://www.fly.io/docs/flyctl/machine-run/)
