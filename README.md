# VergeCare for Atlassian Forge — Codegeist 2026

AI-powered construction snagging and property maintenance intelligence, built
for the Atlassian ecosystem.

- Film a property issue and say what you see.
- AI transcribes the clip, describes visible defects, picks the maintenance
  trade, grounds each defect on the frame, and triages severity and cost.
- The Forge app shows defects, trades, and a snag list on one page, then
  turns them into Jira maintenance issues.

## Repository layout

| Path | What it is | Deploy target |
|---|---|---|
| `api/` | Reusable VergeCare inspection API (Next.js). Ported AI backend plus REST endpoints. | Vercel |
| `forge-app/` | Atlassian Forge app: Custom UI one-page inspection experience + resolver. | Atlassian Forge |

The AI engine lives only in `api/`. The Forge app holds no AI keys and no
AI logic; it calls the API over HTTPS.

## Reference implementation

Primary reference: `/Users/igbobaphilip/Projects/vergesnag` (canonical
checkout; `vergesnag-demo/src` is byte-identical). `vergefield-os` is a
simpler variant used only as a secondary reference.

Copied verbatim from vergesnag:

- `src/server/analyze-video.ts` — video transcription, defect description,
  trade classification, severity/cost triage (Meta `muse-spark-1.2`)
- `src/server/sam.ts` — defect grounding boxes (Meta `sam-3.1`)
- `src/server/media-store.ts` — Blob/local media storage (doc helpers removed)
- `src/lib/media-inference.ts` — keyword trade fallback
- `src/lib/checklist-template.ts`, `src/lib/report-sections.ts` — snag list
- `src/lib/compress-video.ts` — browser clip compression (used by the Forge UI)
- `src/db/index.ts` — Postgres connection
- Unit tests for the above (`vitest`, all passing)

Written new for this repo: the REST layer, browser-grant auth, the trimmed
Drizzle schema and reporting pipeline, and the entire Forge app.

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

- [x] Audit of existing projects; `vergesnag` selected as reference
- [x] `api/`: ported AI backend, REST endpoints, grants, tests (75 passing)
- [x] `forge-app/`: one-page inspection UI (upload top, results bottom)
- [x] `forge-app/`: per-defect Jira issues + Rovo agent (10 logic tests)
- [ ] API deployed to Vercel (owner: Part 2 of docs/OWNER-GUIDE.md)
- [ ] Forge app installed (owner: Part 3 of docs/OWNER-GUIDE.md)
- [ ] End-to-end test on the deployed pair (owner: Part 4)
