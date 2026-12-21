# Dev journal

A running record of decisions, findings, and open questions, newest at the
bottom. Findings record **evidence**: what was tested, what was observed,
and what it does and doesn't prove.

Earlier protocol knowledge lives in the sibling project
`..\GP-200-GP-50-Patch-Manager` (its `DEV_JOURNAL.md`, and the CLI repo's
`PROTOCOL.md` / `PROTOCOL_NOTES.md`). This journal records what's new here
and points there rather than copying.

## Open questions

- **Q1. Where does the app run?** Browser PWA (IndexedDB, OPFS SQLite, or
  a user-chosen folder via the File System Access API) or desktop
  (Electron/Tauri, plain SQLite). HANDOFF.md leans to a user-chosen folder
  plus export. Decide after Stages 2-3. (2026-12-20.)
- **Q2. Write rules for globals, styles and uploads.** To set with the
  developer before any write to a pedal (CLAUDE.md, "Project rules").
  (2026-12-20.)
- **Q3. Do the published upload protocols work on our firmware?** IR and
  SnapTone upload to the GP-200 (1.8.0) and GP-50 (1.1.0), as done by VLTN
  Tone Studio, gp200-studio and NamtoClo (SURVEY.md). Stage 2. Needs Q2
  first. (2026-12-20.)
- **Q4. Can the pedal report anything about an IR or SnapTone besides its
  name** (size, checksum)? If so, the audit could verify more than names.
  Known so far: the GP-50 has reads for IR names (0x20) and SnapTone names
  (0x24); a firmware-based report (developer's copy,
  `Documents\GP-200\Reference\IR_SNAPTONE_BACKUP_REPORT.md`, GP-50 1.1.0)
  says no stock message returns their data, and that the pedal stores
  uploaded bytes unchanged, so re-uploading saved bytes restores the same
  sound. GP-200 not examined. (Sibling journal Q21; 2026-12-20.)
- **Q5. Do VLTN backups include IR/SnapTone files and global settings?**
  Read its `app/src/main/ipc/` and `host/web/` backup code. (2026-12-20.)
- **Q6. GP-50 NAM formats**: drewmerc302 says A1 only; VLTN converts A1
  and A2 to SnapTone; may agree (conversion happens before upload).
  (2026-12-20.)
- **Q7. GP-200 user style rename command**: not in any surveyed repo;
  capture from Valeton's editor. Low priority (DESIGN.md). (2026-12-20.)

## Resolved

- **Q8. Four rules to confirm (A15-A18)** (2026-12-20, developer:
  "Confirm all four"). Restate earlier decisions; tidy folders and short
  names; test steps say what they check; no repeated reminders for
  waiting items. Tagged "confirmed 2026-12-20" in the personal
  `C:\Users\dpark\.claude\CLAUDE.md`; copy pushed to `ai-dev-practices`
  (66cd43f). The rules review (`RULES-REVIEW.md`) is now complete.
- **Licence and testing folder** (2026-12-20, developer): GPL-3.0 yes.
  Each project keeps its own testing folder, since work may be under way in
  several projects at once; this one's is `Valeton-Pedal-Editor-testing`.
- **Styles: what are they, and does the GP-50 have them?** (2026-12-20,
  developer, with a screenshot of Valeton's GP-200 editor.) A label on a
  GP-200 patch: `-`, 11 factory styles, 8 user-named. Used only to filter
  the patch list in Valeton's GP-200 editor; no effect on sound. The GP-50
  has none (developer checked the pedal and Valeton Suite on the phone).
  Low priority. Read path already published in gp200-studio (SURVEY.md,
  "Styles").

## 2026-12-20: Kickoff, Stage 1 survey, project setup

**Why:** start of the project from `HANDOFF.md` (written at the end of a
session in the sibling project). Stage 1 of the plan: survey existing
open-source editors and decide fork, contribute, or start fresh.

**Survey** (read only: GitHub API, READMEs, docs, file trees, web search;
nothing cloned or run): full results in `SURVEY.md`. In short:

- IR upload, NAM-to-SnapTone conversion and upload, and global settings
  are already done for both the GP-200 and GP-50 in GPL-3.0/MIT code;
  VLTN Tone Studio (GPL-3.0, Electron/React/TS, active, ~377 test files,
  simulators per model) covers both pedals.
- No editor keeps a database as the master copy. VLTN comes closest: a
  TONE3000 tone keeps one link to the slot it was sent to; backups are
  folders of patches with compare and restore.
- VLTN's own roadmap: GP-50 and GP-200 support isn't hardware-verified;
  waiting on someone with the pedals.
- VLTN's contribution check refuses `Co-authored-by:` trailers and AI
  tool/instruction files.

**Decision** (developer): start fresh; ask VLTN's maintainer about the
idea. Draft discussion post: `VLTN-DISCUSSION-DRAFT.md` (their issue
config sends ideas to Discussions first). Recorded in `DESIGN.md`.

**Found after the survey, in the sibling journal** (Claude read it while
setting up; it should have been read first, see the proposed addition
below):

- VLTN and drewmerc302 were already read on 2026-11-20, and again on
  2026-12-11 (VLTN uploads IRs and SnapTones to both families, says they
  can't be read back, and keeps a copy of each uploaded file).
- VLTN's notes say its GP-50 effect list (`fxid_ring.json`) is derived
  from Valeton's own data and shouldn't be redistributed: don't copy it.
- Sibling Q21 (IR/SnapTone backup) holds the firmware report and the
  GP-50 name reads; carried into Q4 above.
- The sibling journal (2026-12-11/12) says the developer doesn't use IRs
  or SnapTones themself ("the built-in sounds are enough"); this project
  is aimed at users who do.

**Setup:** `git init` (branch `main`); `CLAUDE.md` from
`ai-dev-practices\templates\CLAUDE.md`; `DESIGN.md`; this journal;
`LICENSE` (GPL-3.0, copied from the sibling project; confirmed);
`.gitignore` (root-level test output, editor swap files); private GitHub
repo `donpark2000/Valeton-Pedal-Editor`.

## Proposed additions to the standards skill

- **Read the predecessor project's notes on a topic before researching
  it** *(candidate)*. A new project spun out of an old one should search
  the old journal for each topic (names of tools, repos, features) before
  a survey or experiment, even when the handoff seems complete.
  *Evidence:* the Stage 1 survey here re-read VLTN Tone Studio and
  drewmerc302/valeton-gp50 from scratch; the sibling journal had read
  both a month earlier, with findings the handoff didn't mention (an
  effect list not to redistribute, the IR/SnapTone firmware report).

## 2026-12-20: Status (start here next session)

- **Done:** Stage 1 survey (`SURVEY.md`); decision to start fresh;
  project set up and pushed.
- **Posted 2026-12-20** (developer): VLTN discussion
  <https://github.com/grzmol/VLTN-Tone-Studio/discussions/154> (Ideas),
  from `VLTN-DISCUSSION-DRAFT.md` as edited by the developer. No reply
  expected on any timescale; check it in the monthly survey.
- **Rules reviewed** (developer): carried into `CLAUDE.md`, "Rules";
  A15-A18 confirmed later the same day (Q8, Resolved). Working-together rules moved to the
  personal `C:\Users\dpark\.claude\CLAUDE.md` (developer: "Yes, move
  them"), so they apply in every project; this repo's CLAUDE.md points
  there.
- **Next:** Stage 2 planning. Read the published IR/SnapTone/globals
  protocol code (VLTN, gp200-studio, NamtoClo, drewmerc302's `re/`) and the
  sibling journal's Q21 material, list each protocol with its source and
  confidence, and agree the write rules (Q2) before any hardware test.
