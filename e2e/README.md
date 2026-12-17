# VergeCare Forge e2e

Browser end-to-end for the inspection flow, mirroring the Meta-demo
video: two narrated repair clips in → defects, trades, snag list out →
Jira work orders. Runs the real frontend (Vite) in the installed Google
Chrome against the real API with a scratch Postgres. The Forge runtime
itself is mocked (`fixtures/bridge.ts`): config/grants point at the
local API, Jira project/issue calls return demo data.

## Prereqs

- Google Chrome installed (`/Applications/Google Chrome.app`).
- Postgres binaries (`initdb`, `pg_ctl`) for the scratch database.
- A Meta Model API key for real AI findings (else inspections complete
  with empty defects). Borrow from `vergesnag/.env.local` at runtime.

## Install

```bash
cd e2e
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install  # uses installed Chrome
```

## Run

Terminal 1 — scratch Postgres + API:

```bash
initdb -D /tmp/vc-e2e/pg -U postgres --auth=trust
pg_ctl -D /tmp/vc-e2e/pg -o "-p 54331 -c listen_addresses=localhost" -l /tmp/vc-e2e/pg.log start
createdb -h localhost -p 54331 -U postgres vergecare_e2e
cd ../api
export DATABASE_URL=postgresql://postgres@localhost:54331/vergecare_e2e
export VERGECARE_API_TOKEN="$(openssl rand -hex 32)"
export META_MODEL_API_KEY="$(grep '^META_MODEL_API_KEY=' ../../vergesnag/.env.local | cut -d= -f2)"
npx drizzle-kit push
npm run dev  # :3003
```

Terminal 2 — frontend (`VC_E2E=1` swaps `@forge/bridge` for the test
stub, since the real bridge throws outside Atlassian products):

```bash
cd ../forge-app/frontend
VC_E2E=1 npm run dev -- --port 5173
```

Terminal 3 — tests:

```bash
cd ../e2e
export VC_API_BASE=http://localhost:3003 VC_API_TOKEN="<same token>"
npx playwright test
VERGECARE_API_BASE=$VC_API_BASE VERGECARE_API_TOKEN=$VC_API_TOKEN npm run rovo-path
```

## Artifacts (gitignored)

- `artifacts/01-form.png`, `02-results.png`, `03-jira.png`
- `artifacts/inspection-id.txt` — links the browser run to `rovo-path`
- `artifacts/test-results/` — per-test Chrome video recordings
