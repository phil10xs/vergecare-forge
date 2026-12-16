# VergeCare Forge App

One-page Atlassian Forge app (Custom UI + resolver):

- **Top:** inspection input — address, priority, trade hint, notes, capture
  picker, Analyse button, live progress.
- **Bottom:** results — title, trade/severity/cost badges, per-capture
  defects with SAM grounding overlays, snag-list checklist, report notes.

## How it connects

```
browser (Custom UI) ──invoke──▶ resolver ──Bearer──▶ API /api/grants
browser ──grant──▶ API /api/uploads/token ──▶ Blob (video bytes)
browser ──grant──▶ API /api/submissions ──▶ AI pipeline ──▶ results
```

The resolver holds the master API token and mints short-lived browser
grants. Long AI runs stay on plain browser fetches, clear of Forge function
timeouts. Large videos upload straight from the browser to Blob storage.

## Build

```bash
cd frontend
npm install
npm run build     # typecheck + Vite bundle -> ../static/verge-care
```

The `static/verge-care/` bundle is the `main` resource in `manifest.yml`
and is git-ignored; rebuild before every `forge deploy`.

## Deploy (needs an Atlassian developer account)

```bash
cd forge-app
forge register
forge variables set VERGECARE_API_BASE https://<your-api>.vercel.app
forge variables set VERGECARE_API_TOKEN <same value as the API env var>
forge deploy
forge install     # choose a Jira site; open VergeCare Inspection in nav
```

`forge tunnel` works for local UI iteration (rebuild the frontend after
changes; the tunnel serves the static resource from disk).

## Jira integration

- Results include a Jira card: pick a project, file **one issue per
  defect** — ADF description (seen/heard/marked areas/clip link), priority
  from severity, `vergecare` + trade labels, clip remote link, plus the
  original file attached when it is ≤25 MB.
- Creation is idempotent (mappings in Forge storage) and picks a valid
  issue type per project via createmeta, retrying without priority where
  restricted. Pure mapping logic is unit-tested (`node --test
  src/jira-pure.test.mjs`).
- Scopes: `read:jira-work`, `write:jira-work` (accept the upgrade prompt
  on reinstall).

## Rovo agent

`VergeCare Maintenance Assistant` (`rovo:agent`) with three actions:
`get-inspection-details`, `list-open-maintenance`, and
`create-maintenance-issues` (approved Jira filing — it asks for the
inspection ID and project key rather than guessing). Find it under Rovo →
Agents after install.

## Manifest notes

- Egress allowlists `*.vercel.app` (API) and
  `*.public.blob.vercel-storage.com` (uploads). Tighten the API entry to the
  exact deployment host once it is live.
- Runtime `nodejs22.x`.

## Reused code

- `frontend/src/compress-video.ts` — verbatim from vergesnag; re-encodes
  clips over 20 MB to 720p before upload.
- `frontend/src/overlay.ts` — `fitBoxToContain` copied from the API's
  `sam.ts` so grounding boxes render in the same coordinate space.
- `frontend/src/frame.ts` — new: grabs a JPEG still from each clip for SAM
  grounding (the API pairs frames to videos by index).
