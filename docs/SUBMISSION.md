# Devpost Submission Draft — VergeCare for Atlassian Forge

Fill the bracketed fields after deploy day, then paste into
<https://codegeist2026.devpost.com/> → Enter a Submission.
Deadline: Dec 22, noon Pacific. Target: submit Dec 21.

## Title

VergeCare — AI snagging inspections that file their own Jira issues

## Tagline

Film a property defect, get AI findings plus tracked Jira maintenance
issues with evidence, trade labels, and priority.

## Category

Apps for Specialized Industries.

## Bonus prizes entered

- **Best Agents — Rovo/Assignable Agents.** Genuine `rovo:agent` module:
  VergeCare Maintenance Assistant with three Forge actions
  (`get-inspection-details`, `list-open-maintenance`,
  `create-maintenance-issues`). It answers questions about inspections,
  summarizes outstanding maintenance, and files defects as Jira issues
  after asking for the inspection ID and project key.

## Pitch (paste into "About the project")

Property snagging today means rewatching shaky clips, retyping defects,
and chasing trades over chat. VergeCare replaces that with one flow:
film the issue and say what you see — AI transcribes the clip, describes
each visible defect, suggests the maintenance trade, marks each defect on
the frame, and triages severity. One click files every defect as a Jira
issue with evidence, trade labels, and priority, and the Rovo agent keeps
the whole team briefed on what is still open.

Built for residential property managers and maintenance coordinators who
run repairs through Jira. The AI engine (video understanding, defect
grounding, triage) is a reusable API; the Forge app is the Atlassian
experience around it: Jira global page, native issues, Rovo agent.

## Links

- Demo video (public YouTube, <5 min): [URL]
- Installation link (Distribution → Sharing → Jira):
  <https://developer.atlassian.com/console/install/f8dcbdf7-9c6c-423e-a4cc-cc285addd503?signature=AYABeBMewm3KGKwKdTnT%2FYbC8CEAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBKamoXpDB9CxokYYEI4yyYgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDJf%2BC6uduBs%2Bhy1gqwIBEIA7wM3hARylNdi14SJLRi7C1ryD%2F5vsmFnibEpVE4GR1vcZ%2Fjai%2BLtNGXc3pVIKJWP6jD7qDj64W0Z4aygAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgExyLo7k90QcCbfqhgsRxc5AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMIgIkKyiC1%2BVbUad4AgEQgDun2U%2FUlYMQIKL6l7xvV4z1EXeh7Qhekj%2F%2BeLB%2ByJZV8284fL13paa4I6NCyh8eOJBF6aVNe%2FVacpcURAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEARFnZC%2BoUkWPjoVzMY8kbN0AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxdi9T3V3n0nFeWUjwCARCAOyJy44stthgQOQQv8Zr0ztNQyud4WsBZOHVH8awOQJ8JoYL4SQWn4EGh2siIS6TYv2lVQQEn2iyk11iLAgAAAAAMAAAQAAAAAAAAAAAAAAAAAJQkNtvnbJpMM%2FHSXZ7MdrD%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIHhvrDQnizW5jjlH6E4iuQ7j%2FfydP25bGvj%2Be1D3doZKa8rVgDVe4XtoJ5fqbORK8ksa%2BxC0m6QPBPaYt7jXGsj6g%3D&product=jira>
- Code: <https://github.com/phil10xs/vergecare-forge>
- App ID (Developer Console): `ari:cloud:ecosystem::app/f8dcbdf7-9c6c-423e-a4cc-cc285addd503`

## Instructions for judges (paste into testing instructions)

1. Open the installation link above as a Jira Cloud site admin, pick your
   site, and install (accept the read/write Jira scopes).
2. Open **VergeCare Inspection** in the Jira top navigation.
3. Enter any property address, attach 1–4 short property videos, photos,
   or voice notes (2+ clips shows the full flow), and press **Analyse
   inspection**. Analysis takes ~1–2 minutes per clip.
4. Results appear on the same page: title, trade and severity badges, one
   defect card per capture (transcript, description, marked frame areas),
   and the snag-list checklist.
5. Pick your Jira project and press **Create Jira issues**: one issue per
   defect, with evidence, trade labels, and priority. Re-pressing returns
   the same issues (no duplicates).
6. In Rovo → Agents, open **VergeCare Maintenance Assistant** and try:
   “Summarize my open VergeCare maintenance issues”, “Help me follow up
   on a VergeCare inspection” (the inspection ID is under the result
   title), “Create Jira issues for my inspection”.
7. No configuration needed — the app ships pre-connected to its API.

## Verification log (evidence this submission is real)

Locally verified (Dec 15, new code, this machine):

- API: typecheck clean, 75 vitest tests pass, production `next build`
  succeeds with all 10 routes.
- API e2e (scratch Postgres, no AI key): 18/18 checks — auth rejections,
  validation errors, full multipart submission completing with keyword
  fallback title, all read endpoints, media serving.
- Forge: 10 `node --test` Jira-mapping tests pass, all resolver sources
  syntax-check, manifest YAML validates, frontend `tsc` + Vite build
  green, `@forge/api` + `@forge/resolver` load.
- Real-AI local run (Dec 16, 2 demo clips + SAM frames): transcripts,
  descriptions, trades (Cleaner, Carpenter), 1 SAM grounding box,
  severity, 12-item checklist, and report all returned; status completed.

Still to verify on the deployed pair (needs owner setup, Parts 2–4 of
OWNER-GUIDE.md):

- [x] `GET /api/health` → `{"ok":true,"db":"up"}` on the Vercel URL
- [x] Multi-clip inspection returns AI transcripts + defects + regions
- [x] Issues created in a real Jira project with attachments/links
- [ ] Rovo agent answers all three starter prompts correctly
  (Summarize confirmed live Dec 16; other two pending owner report)
- [ ] Fresh-eyes repeat run with a new clip, first try
