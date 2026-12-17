# Demo Video Script — 3 minutes 30 seconds

Public on YouTube, linked on Devpost. Total runtime 3:30 (210 s).
Record at 1080p with the Jira site and API already deployed. One
continuous take per scene; the only speed effect is the Analyse wait
(see Scene 2). No cost figures anywhere — do not mention cost.
Audio is voiceover plus low native clip audio only: no copyrighted
music and no third-party trademarks on screen (Devpost rule — a
royalty-free bed is optional, note its license if you use one).

This script is written so it can be handed to Cursor (or another editor)
as-is: scene timings, on-screen actions, verbatim voiceover, and edit
cues are all below. The full voiceover is also collected in one block
near the end for TTS / re-voicing.

## Source clips (use these two)

Both live in the original-voice backup (NOT the re-voiced guide copies):

- Walkthrough 1 — weedy rear alley (Gardener):
  `/Users/igbobaphilip/Projects/vergesnag-demo/.demo-media-backup/repair-garden.mp4`
  (10.4 s)
- Walkthrough 2 — bathroom mould (Cleaner):
  `/Users/igbobaphilip/Projects/vergesnag-demo/.demo-media-backup/repair-mould.mp4`
  (16.9 s)

Copy both to a working folder before recording; do not commit them
(`*.mp4` is gitignored). Scene 1 plays short excerpts on screen;
Scene 2 attaches the full files to the inspection. Two defects in,
two snag items out.

## Scene 1 — Hook + walkthrough clips (0:00–0:25, 25 s)

ON SCREEN: cold open on Walkthrough 1 full-screen (~4 s excerpt, alley),
hard cut to Walkthrough 2 full-screen (~5 s excerpt, mould), then wipe
to the VergeCare Inspection page already open in Jira, with a title
card over the wipe: “VergeCare — an Atlassian Forge app for Jira”.

VOICEOVER:

> Every property snag starts like this: a shaky walkthrough video and
> a voice note. A weedy alley nobody told the gardener about. Mould
> behind a bathroom door. Today that footage dies in chat threads.
> VergeCare, built on Atlassian Forge, turns it into a snag list of
> tracked Jira work orders — in minutes.

EDIT: burn small captions over each excerpt ("Walkthrough 1 — rear
alley", "Walkthrough 2 — bathroom mould"). Keep native clip audio low
under the VO for texture, then duck fully out on the wipe.

## Scene 2 — Inspection (0:25–1:55, 90 s, the core — do not rush)

ON SCREEN (screen-record the VergeCare Inspection page):

1. Type the plot address ("66 Paul Street"), attach both walkthrough
   files, press **Analyse inspection**. (0:25–0:50)
2. THE WAIT — keep recording continuously, no cuts. In the edit,
   speed-ramp this whole wait 8–16x until the results first paint, so
   it occupies ~10 s of screen time. Overlay a banner for the whole
   ramp: "Analysing walkthroughs… (sped up)". (0:50–1:00 screen time)
3. Drop to normal speed the frame results appear. Scroll slowly: title,
   trade + severity badges, snag item 1 (read one transcript line,
   point at a marked defect on the frame), snag item 2, snag-list
   checklist. (1:00–1:55)

VOICEOVER (the middle paragraph plays OVER the sped-up wait):

> Plot 66, Paul Street. Two walkthrough clips attached. Hit Analyse.
>
> The AI transcribes the walkthrough notes, describes each defect it
> sees, assigns the trade, marks every snag on the frame, and triages
> severity — from cosmetic touch-ups to urgent make-safes.
>
> Two clips, two snag items, one snag list. Gardener for the alley,
> Cleaner for the mould — transcript, marked frame, and checklist on
> a single page.

EDIT: never freeze-frame the wait — viewers must see real progress
states flying by. Cut the ramp exactly on results-first-paint; a soft
"ding" or zoom punch-in on the title sells the landing.

## Scene 3 — Jira work orders (1:55–2:40, 45 s)

ON SCREEN:

1. Pick the demo project, press **Create Jira work orders**. Open one work
   order: description sections, priority, trade labels, clip evidence,
   and the inspection ID block at the top.
2. Show the project board with both work orders as tracked snag work.

VOICEOVER:

> One click raises every snag as a Jira work order — photo evidence,
> trade assignment, and priority included. The snag list is now
> tracked work, not chat history.

EDIT: linger ~3 s on the inspection ID block — Rovo needs it in the
next scene, so viewers must register where it lives.

## Scene 4 — Rovo (2:40–3:15, 35 s)

ON SCREEN (open the VergeCare Assistant in Rovo):

1. "Summarize my open VergeCare maintenance issues." Show the answer.
2. "Help me follow up on a VergeCare inspection," paste the ID copied
   from the ticket, show the defect summary.

VOICEOVER:

> And the site team stays briefed — manager, caretaker, coordinator.
> The Rovo agent summarizes the open backlog, briefs you on any
> inspection, and files new work orders on request. Just paste the
> inspection ID from the ticket.

EDIT: picture-in-picture or quick cutaway when copying the ID from the
Jira ticket, so the link between Scene 3 and Scene 4 is unmistakable.
If time allows, flash the agent's three actions on screen so judges
register the full bonus-prize scope.

## Scene 5 — Close (3:15–3:30, 15 s)

ON SCREEN: back on the snag list, slow push-in; end card with app name
plus “Built on Atlassian Forge — Jira + Rovo”.

VOICEOVER:

> VergeCare: film the snag, and it becomes a tracked work order.
> This one's residential — same flow for construction, facilities,
> leisure, and hotels. Walkthrough videos in, Jira work orders out —
> powered by Atlassian Forge.

## Full voiceover (copy-paste for TTS / Cursor voiceover)

> Every property snag starts like this: a shaky walkthrough video and
> a voice note. A weedy alley nobody told the gardener about. Mould
> behind a bathroom door. Today that footage dies in chat threads.
> VergeCare, built on Atlassian Forge, turns it into a snag list of
> tracked Jira work orders — in minutes.
>
> Plot 66, Paul Street. Two walkthrough clips attached. Hit Analyse.
>
> The AI transcribes the walkthrough notes, describes each defect it
> sees, assigns the trade, marks every snag on the frame, and triages
> severity — from cosmetic touch-ups to urgent make-safes.
>
> Two clips, two snag items, one snag list. Gardener for the alley,
> Cleaner for the mould — transcript, marked frame, and checklist on
> a single page.
>
> One click raises every snag as a Jira work order — photo evidence,
> trade assignment, and priority included. The snag list is now
> tracked work, not chat history.
>
> And the site team stays briefed — manager, caretaker, coordinator.
> The Rovo agent summarizes the open backlog, briefs you on any
> inspection, and files new work orders on request. Just paste the
> inspection ID from the ticket.
>
> VergeCare: film the snag, and it becomes a tracked work order.
> This one's residential — same flow for construction, facilities,
> leisure, and hotels. Walkthrough videos in, Jira work orders out —
> powered by Atlassian Forge.

## Recording checklist

- [ ] Jira test site has an empty demo project ready
- [ ] Both backup clips copied to a working folder (garden 10.4 s, mould 16.9 s)
- [ ] Browser zoom 110–125%, cursor highlight on, notifications off, mic check
- [ ] Record the Analyse wait uncut (you will speed-ramp it in the edit)
- [ ] One dry run off-camera to warm caches and confirm the ramp lands on results
- [ ] Export 1080p, captions on, 3:30 total; upload as public, copy URL into SUBMISSION.md

## Timing budget (must total 210 s)

| Scene | Timecode | Length |
|---|---|---|
| 1 — Hook + clips | 0:00–0:25 | 25 s |
| 2 — Inspection | 0:25–1:55 | 90 s |
| 3 — Jira work orders | 1:55–2:40 | 45 s |
| 4 — Rovo | 2:40–3:15 | 35 s |
| 5 — Close | 3:15–3:30 | 15 s |
