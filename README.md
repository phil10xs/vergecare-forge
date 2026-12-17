# VergeCare for Atlassian Forge — Codegeist 2026

AI-powered construction snagging and property maintenance intelligence, built
for the Atlassian ecosystem.

- Film a property issue and say what you see.
- AI transcribes the clip, describes visible defects, picks the maintenance
  trade, grounds each defect on the frame, and triages severity and cost.
- The Forge app shows defects, trades, and a snag list on one page, then
  turns them into Jira work orders.

## Repository layout

| Path | What it is | Deploy target |
|---|---|---|
| `api/` | Reusable VergeCare inspection API (Next.js). AI backend plus REST endpoints. | Vercel |
| `forge-app/` | Atlassian Forge app: Custom UI one-page inspection experience + resolver. | Atlassian Forge |

The AI engine lives only in `api/`. The Forge app holds no AI keys and no
AI logic; it calls the API over HTTPS.

## How it was built

The AI engine — video understanding, defect grounding, trade
classification, and severity triage — builds on our VergeSnag
inspection prototype. The REST layer, browser-grant auth, the trimmed
Drizzle schema and reporting pipeline, and the entire Forge app were
written new for this repo.

## Quick start

### 1. API on Vercel

```bash
cd api
npm install
cp .env.example .env.local   # fill in DATABASE_URL, META_MODEL_API_KEY, VERGECARE_API_TOKEN
npx drizzle-kit push         # create tables
npm run dev                  # local: http://localhost:3003
```

Deploy with the Vercel CLI or dashboard from `api/`, then set the same env
vars there. See [api/README.md](api/README.md) for the endpoint reference.

### 2. Forge app

```bash
cd forge-app/frontend
npm install
npm run build                # emits the Custom UI bundle to forge-app/static/verge-care
cd ..
forge register               # needs an Atlassian developer account (one-off)
forge variables set VERGECARE_API_BASE https://<your-api>.vercel.app
forge variables set VERGECARE_API_TOKEN <same value as the API env var>
forge deploy
forge install                # pick your Jira test site
```

Then open **VergeCare Inspection** from the Jira top navigation.
See [forge-app/README.md](forge-app/README.md) for details.

## Auth model

- The API's master token (`VERGECARE_API_TOKEN`) lives in exactly two
  server-side places: the Vercel env and the Forge resolver env.
- The Forge frontend never sees it. The resolver mints short-lived
  (15-minute) HMAC browser grants; uploads, submissions, and reads use those.
- All API routes except `GET /api/health` require the master bearer token
  or a live grant.

## Status

- [x] `api/`: AI backend, REST endpoints, grants, tests (75 passing)
- [x] `forge-app/`: one-page inspection UI (upload top, results bottom)
- [x] `forge-app/`: per-snag Jira work orders + Rovo agent (11 logic tests)
- [ ] API deployed to Vercel (owner: Part 2 of docs/OWNER-GUIDE.md)
- [ ] Forge app installed (owner: Part 3 of docs/OWNER-GUIDE.md)
- [ ] End-to-end test on the deployed pair (owner: Part 4)
