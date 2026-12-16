# VergeCare Inspection API

Reusable AI inspection backend for the VergeCare Forge app. Next.js App
Router, Postgres (Drizzle), Vercel Blob media storage. Deploys to Vercel;
the Forge app is its only client.

AI pipeline per capture (ported from vergesnag, same behaviour):

1. Store the capture (Blob when `BLOB_READ_WRITE_TOKEN` is set, else disk).
2. Video: transcribe + describe + classify trade (`muse-spark-1.2`).
3. Still frame + concept: grounding boxes (`sam-3.1`).
4. Transcript + description: severity + UK cost band triage.
5. Audio: voice-note transcription. Photo: SAM grounding from the narration.
6. Trade inference (hinted > Meta-detected > keyword), snag report, done.

Every AI step degrades to null on failure, so an inspection completes even
with the AI key missing — titles and trades fall back to keywords.

## Endpoints

Auth: `Authorization: Bearer $VERGECARE_API_TOKEN`, or a browser grant as
`x-vergecare-grant` header / `?grant=` param. Only `/api/health` is public.

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/api/health` | — | `{ ok, db }` |
| POST | `/api/grants` | — (master token only) | `{ grant, expiresAt }` |
| POST | `/api/uploads/token` | Blob handshake JSON | Blob client token |
| POST | `/api/submissions` | JSON `{ propertyAddress, priority?, description?, narration?, hintedTrade?, blobs[], frames?[] }` or multipart (`media` files + `frame_N` stills) | `201 { id, status }` |
| GET | `/api/submissions/[id]` | — | full aggregate: status + defects + checklist + report |
| GET | `/api/submissions/[id]/status` | — | `{ id, status, title, trade, severity, costBand, … }` |
| GET | `/api/submissions/[id]/defects` | — | per-capture transcript, description, trade, regions, playback URL |
| GET | `/api/submissions/[id]/snag-list` | — | checklist + report sections |
| GET | `/api/media/[id]` | — | capture bytes (local) or Blob redirect |

`POST /api/submissions` analyses synchronously (`maxDuration = 300`).
Hobby-plan deployments cap functions at 60s — keep those to 1–2 short clips.

## Local development

```bash
npm install
cp .env.example .env.local   # DATABASE_URL is required at minimum
npx drizzle-kit push
npm run dev                  # http://localhost:3003
npm test                     # vitest (75 tests)
npx tsc --noEmit
```

Without `META_MODEL_API_KEY` the AI steps return null and the pipeline still
completes (keyword fallback). Without `BLOB_READ_WRITE_TOKEN` uploads go to
`./uploads/`.

## Environment

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection string |
| `VERGECARE_API_TOKEN` | yes | Master bearer token (also set as a Forge variable) |
| `META_MODEL_API_KEY` | for AI | Meta Model API key (video/SAM/triage) |
| `BLOB_READ_WRITE_TOKEN` | for prod | Vercel Blob storage |

## Notes

- Source of truth for the schema is `src/db/schema.ts` (`drizzle-kit push`).
  Fresh tables only: no legacy drift helpers were ported.
- Browser grants are stateless HMAC tokens (`src/server/grant.ts`), 15-minute
  TTL, minted by the Forge resolver via `POST /api/grants`.
