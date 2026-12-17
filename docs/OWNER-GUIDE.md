# Owner Guide — live and tested end-to-end in ~2 hours

Goal for the next 2 hours: API live on Vercel, app installed on your Jira
site, and the full flow tested (videos → defects → Jira issues → Rovo).
Video recording and Devpost submission follow the same day (Part 5).

> Deadline: Codegeist 2026 closes **Dec 22, noon Pacific**. Submit a day
> early — generate the install link from the final production deploy.

## Risk solutions (read first, 2 min)

| Risk | Solution — already handled |
|---|---|
| Single-demo-path judging penalty | Use **2–3 issue videos** from your demo sites in the test (Part 4). Multiple clips → multiple defects → multiple Jira issues. |
| Nothing deployed | This guide: exact commands, ~1 h hands-on. I build while you do Part 1. |
| Evidence broken in production | `BLOB_READ_WRITE_TOKEN` is **required** (Part 2b). Without it, Vercel has no disk and clip playback 404s. |
| Empty AI findings | `META_MODEL_API_KEY` is **required** (Part 2c). Without it, inspections complete but with no transcript/defects. Verify in Part 4. |
| Forge CLI refuses to run | Upgrade Node first: `brew upgrade node` (needs ≥26.12.1). |
| Scope changes break the install | After any manifest scope change: `forge deploy -e production`, then accept the upgrade/reinstall prompt. |

## Part 1 — Accounts (15 min, do while I build)

1. **Devpost:** <https://codegeist2026.devpost.com/> → Join Hackathon.
2. **Atlassian:** log in at <https://developer.atlassian.com/console/myapps/>.
   Need a Jira test site (admin)? Create a free one at
   <https://www.atlassian.com/try> (~5 min).
3. **Vercel:** log in at <https://vercel.com>.
4. **This machine:**
   ```bash
   brew upgrade node && node --version   # want v26.12.1+
   npm install -g @forge/cli@latest && forge login   # approve in browser
   ```
5. **Push the repo** (Vercel deploys from Git; Devpost wants the code link):
   ```bash
   cd /Users/igbobaphilip/Projects/vergecare-forge
   git commit -m "VergeCare Forge: inspection API + Forge app with Jira and Rovo"
   gh repo create vergecare-forge --public --source=. --push
   ```
   (No `gh`? Create empty public repo `vergecare-forge` at
   <https://github.com/new>, then `git remote add origin
   git@github.com:<you>/vergecare-forge.git && git push -u origin main`.)

## Part 2 — API on Vercel (20 min)

1. Dashboard → **Add New… → Project** → import `vergecare-forge`.
   Set **Root Directory** to `api`. Deploy once (builds without env vars).
2. **Storage → Create → Postgres → Connect** (all environments).
   Auto-creates `DATABASE_URL`. **Storage → Create → Blob → Connect**
   (auto-creates `BLOB_READ_WRITE_TOKEN`). Both **required**.
3. **Settings → Environment Variables** (Production + Preview):
   - `VERGECARE_API_TOKEN` = `openssl rand -hex 32` (save it — Part 3 needs it)
   - `META_MODEL_API_KEY` = copy from your vergesnag Vercel project (**required**)
4. **Deployments → ··· → Redeploy.** Note the URL, e.g.
   `https://vergecare-forge-api.vercel.app`.
5. Create tables (copy `DATABASE_URL`: Storage → Postgres → .env.local tab):
   ```bash
   cd /Users/igbobaphilip/Projects/vergecare-forge/api
   DATABASE_URL="<paste>" npx drizzle-kit push
   ```
6. Verify: open `https://<your-api>.vercel.app/api/health` →
   `{"ok":true,"db":"up"}`. **Send me the API URL.**

## Part 3 — Forge app on Jira (20 min)

```bash
cd /Users/igbobaphilip/Projects/vergecare-forge/forge-app/frontend
npm install && npm run build
cd ..
forge register
forge variables set --environment production VERGECARE_API_BASE https://<your-api>.vercel.app
forge variables set --environment production VERGECARE_API_TOKEN <same token as Part 2>
forge deploy --environment production
forge install   # pick your Jira test site
```

Variables must be set **before** `forge deploy` (deploys snapshot them).
After any later code change: rebuild frontend, `forge deploy --environment
production`, accept upgrade if prompted. Open **VergeCare Inspection** in
the Jira top nav.

## Part 4 — End-to-end test script (25 min)

Do exactly this; every step has an expected result. Paste me any error text.

1. **Submit (multi-clip):** address + **2–3 issue videos** from the demo
   sites + Analyse. Expect: progress messages, then results on the same page.
2. **Results:** Expect: title, trade badge, severity badge, one snag card
   per clip with transcript + description (+ grounding boxes where SAM
   fired), 12-item snag list, report notes. No cost figures anywhere.
3. **Jira:** pick your project → **Create Jira work orders**. Expect: one linked
   issue key per snag; each work order has description sections, priority from
   severity, `vergecare` + trade labels, clip link (file attached if ≤25MB).
   Re-click → same keys, no duplicates.
4. **Rovo:** open Rovo → Agents → **VergeCare Assistant**.
   - “Summarize my open VergeCare maintenance issues” → lists the new work orders.
   - “Help me follow up on a VergeCare inspection” → asks for the
     inspection ID (under the result title, or under “VergeCare
     inspection” in any created Jira issue) → summarizes snags.
   - “Create Jira issues for my inspection” with ID + project key → files them.
5. **Fresh-eyes check:** in a private window, repeat step 1 with a different
   clip. Expect: works first try, no console errors.

If step 1 shows empty findings → `META_MODEL_API_KEY` missing/wrong on
Vercel (redeploy after fixing). If clips won't play → Blob store missing.

## Part 5 — Video + Devpost (after the 2 h, same day)

1. Final `forge deploy --environment production`.
2. Developer Console → app → **Distribution → Sharing → Jira** → copy the
   **installation link**. Never enable Marketplace licensing on this app.
3. Record ≤5 min, public on YouTube: (0:30) problem → (2:00) live 2-clip
   run to Jira issues → (1:00) board + Rovo summary → (0:30) close.
4. Devpost → Enter a Submission: video link, install link + judge setup
   notes (install as admin → open app → submit clips → create issues; no
   config needed), category **Apps for Specialized Industries**, bonus
   **Rovo/Assignable Agents**, repo link, App ID from the console.

## Checklist

- [ ] Parts 1–3 done, health check green, API URL sent to me
- [ ] Part 4: all 5 steps pass (multi-clip, results, Jira, Rovo, fresh eyes)
- [ ] Install link generated from final production deploy
- [ ] Video recorded, public, linked
- [ ] Devpost submitted (target a day before the deadline)
