# Notes for Claude

This repository is the **GP-200 & GP-50 IR & NAM Manager**
(`GP-200-GP-50-IR-NAM-Manager` on GitHub), started on 2026-12-20 as the
Valeton Pedal Editor and renamed on 2026-12-23, with its folders on the PC.
Since 2026-12-21 (developer) it is a smaller, standalone tool, not an
editor: it keeps track of exactly which IR and NAM files were loaded onto
Valeton pedals (GP-50 and GP-200) and where, so it can be repeated, and
points out where the pedal no longer matches. It loads the files itself
since 2026-12-23, and also tracks changes made with Valeton's software.
`DESIGN.md` holds the current goal. `HANDOFF.md` holds the founding goal (a full editor, now
replaced); `SURVEY.md` holds the Stage 1 survey of existing editors and
the decision to start fresh.

## Starting a session

Do this at the start of every session, before anything else, without
being asked (the developer's first message may just be "start"):

1. Load the `software-project-standards` skill and read its `WEB-UI.md`
   (a web app was chosen on 2026-12-22).
2. Read `DESIGN.md` (decisions). In `DEV_JOURNAL.md` (reasoning, findings),
   read the "Open questions" section and the **latest "Status (start here
   next session)" entry**; the journal gets long, so read older entries
   only when a task needs them.
3. Check `git status` and that the branch matches GitHub (`git fetch`).
4. Reply with a short summary: where things stand, why we're doing the
   current work (a line or two; the developer works across days with no
   easy way to look back at past sessions), any rules that changed since
   the last session, the next step, and anything needed from the
   developer. Then wait for the go-ahead.
5. Name the session in the sidebar as `<Mon D> · <topic>` (e.g. "Oct 2 ·
   Designed UI: build"), once the go-ahead makes the topic clear, so
   sessions can be told apart. Rename it if the work changes a lot.

## Working standards

Follow the `software-project-standards` skill. If it isn't available,
the short version:

1. **Debug output with every feature**, hooked into the project's debug
   log, with a "save log to file" that includes environment details.
2. **A test with every feature**, covering the normal case and at least
   one failure or edge case. Fake the pedals; the automated suite never
   needs real hardware.
3. **One command runs the whole regression suite** with a single
   pass/fail verdict. Tests are hermetic: temp folders only, no hardcoded
   paths, nothing left behind.
4. **Keep `DEV_JOURNAL.md` current as you go.** Record evidence, not just
   conclusions. Move open questions to "Resolved" with the evidence that
   settled them.
5. **Log lessons** in the journal's "Proposed additions to the standards
   skill" section as they happen; review them with the developer at
   checkpoints. Project-specific ones stay in the journal.

## Rules

Who set each rule is in brackets. "Review 2026-12-20" means the developer
accepted it in the review of the old project's rules (`RULES-REVIEW.md`,
row number given). Claude doesn't add a rule, limit or step by inference:
it proposes one and waits for a yes.

### Working together

The rules for working together in every project (rules come from the
developer, commits and handoffs, questions, building and test work, the
standards skill) are in the developer's personal
`C:\Users\dpark\.claude\CLAUDE.md`. Claude Code loads it in every project.
They were moved there on 2026-12-20 at the developer's request (review
rows A1-A12 and A14-A18). That file is outside this repo; this project's
rules win where the two differ.

This project only:

- **A monthly survey** of what's new for the GP pedals (apps, firmware,
  tools), re-checking known projects, done once for both this project and
  the Patch Manager (A13).

### The app

- **Words:** a **slot** is a numbered place that holds a patch, and only a
  patch; say "patch slot" where that's clearer. A patch is what's in a
  slot. User IRs and SnapTones are not in slots (developer, 2026-11-22,
  2026-12-08; review 2026-12-20, B3). Until the developer chooses a word
  for where an IR or SnapTone is kept, Claude says "IR place" and
  "SnapTone place", the old journal's wording.
- **App text** no more verbose than Valeton's own software; no piling on
  safety warnings (B1). **No screen with ambiguous or contradictory
  state**; on a one-action screen, everything shown relates to that
  action (B2).
- **One clear way to do a thing on a screen**, not two buttons for the same
  thing (developer, 2026-12-24).
- **Anything the user can press looks unambiguously pressable**, and can't be
  mistaken for a block of text (developer, 2026-12-24).
- **A file's pedal is decided by its content**, never its name (B4).
- **Damage** is anything that changes how the pedal plays: patches,
  global settings, IRs, SnapTones (B5).
- **Tools and languages:** whatever suits the job, as long as they're
  free and their licences are compatible with GPL-3.0 (developer,
  2026-12-20, B7). It is a web app (`DESIGN.md`).
  Whether anything is loaded from or sent to other sites is still to be
  decided (B6; journal Q15).
- **Shared GitHub Pages host**, if the app is hosted there: no manifest
  `id`, its own cache and storage-key prefix, deletes only its own
  caches, a test that fails on a manifest `id` (developer, 2026-12-14;
  B8).
- **Pedals:** GP-200 and GP-50. A GP-200LT or GP-200JR is accepted as a
  GP-200 for patches, untested, and the app says so; uploads to them are
  decided separately (B9). GP-5, GP-100, GP-150, GP-180 are out of scope:
  no pedal to test (B10).
- **Licence: GPL-3.0.** Code copied from elsewhere must be
  GPL-3.0-compatible, with its notice and credit kept; code with no
  licence is never copied. Facts from others' code or docs go in our notes
  in our own words (developer, 2026-12-20).
- **Valeton's software:** learning how it works is fine; copying its code
  or images is not (developer, 2026-12-22).

### Writing to the pedal

Patches, global settings and styles are out of scope since 2026-12-21
(`DESIGN.md`). The rules about them below are kept as agreed, but have
nothing to apply to unless the scope grows again.

- **Writes from the app happen only after the user confirms in the app**
  (developer, HANDOFF.md).
- **Never firmware.** **Never learn what a command does by sending it to
  a pedal:** commands come from captures of Valeton's software or from
  published code (C1, C2).
- **Loading IRs and SnapTones** (developer, 2026-12-25; journal Q2):
  - Load only: no delete, no rename, for the first release.
  - Only after the user presses Load, seeing the file, the place and what it
    replaces.
  - The pedal's names are read just before (stop if that place has changed)
    and after (the right name is there, and no other place changed).
  - GP-50: a piece refused or not answered is sent again, up to 3 tries in
    all. GP-200: a failed load isn't repeated automatically.
  - Anything unexpected stops the run and is reported.
  - Which places: today User IR 1-20 on both, SnapTone 51-80 (GP-50) and 1-10
    (GP-200). The developer wants whatever Valeton's software allows; whether
    that includes the GP-50's SnapTones 1-50 is being checked.
- **Patch writes** follow the rules below. **Global settings and style names
  are not written until their own rules are set** with the developer (C1).
- **No patch on either pedal is precious**, and a factory reset is
  acceptable; Claude's tools may write any patch slot without asking first.
  This also covers IR and SnapTone places and global settings, *for now*.
  The developer will say if it changes, e.g. while getting patches ready
  for a gig (developer, 2026-12-20, C3).
- **Backups before a run**, *for now*, same proviso: no patch backup
  before a run (ask if one seems worth it); global settings are backed up
  before they are written; IRs and SnapTones can't be read back, so the
  database is their backup (C4).
- **Before a long write run**, read both usage limits and their reset
  times; start only if the run can finish within both. The method: until
  a run's cost has been measured, both limits need at least 10 points
  left; once measured, at least twice the run's cost; in the weekly
  limit's last 15%, always ask (C5).
- **Pushing from the database** (putting our record back on the pedal): when the pedal differs from
  what the database last saw, stop and ask before overwriting, unless the
  developer explicitly says to go ahead (C6).
- **Reads:** one per patch, re-read only on a timeout or failed check, up
  to 3 times (C7). **Restore:** one read-back compare, no automatic
  rewrites; the user decides (C8). **GP-50 patch writes:** an
  unacknowledged patch is sent again up to 3 times; any other problem
  stops the run (C9). **Stop and report** if a pedal stops answering or
  something changes that shouldn't (C10).
- **Pedal I/O:** remove a step only when hardware proves it unneeded
  (C11).
- **Write-timing tests** use the GP-200's scratch slots 64-A to 64-D;
  scratch IR and SnapTone places to be chosen (C12).

## Files: repo vs. test output vs. keepers

| Place | Holds | Lifetime |
|---|---|---|
| `C:\Users\dpark\Documents\SW-Projects\Valeton-Pedal-Support\GP-200-GP-50-IR-NAM-Manager\` (this repo) | code, tests, docs, journal only | permanent (git) |
| `C:\Users\dpark\Documents\GP-200\` (`Backups`, `IR`, `GP-200 Nam`, `Reference`, ...) | the developer's real backups, IR and NAM files, reference reports | permanent, the developer's |
| `C:\Users\dpark\Documents\SW-Projects\Valeton-Pedal-Support\GP-200-GP-50-IR-NAM-Manager-testing\<date>_<topic>\` | one test session's files: captures, exports, logs | disposable |

Each project keeps its own testing folder, since work may be under way
in several projects at once (developer, 2026-12-20). This one's is
`GP-200-GP-50-IR-NAM-Manager-testing`; the sibling project's is `GP-200-testing`.

- Never put test output in the repo folder. Files Claude makes for a test
  go in the session folder; Claude's own helper scripts stay in its
  scratchpad.
- Test instructions start with `cd` into the session folder and give repo
  tools by full path. Keep using the same commands and names from one
  instruction to the next.
- Purge: once a session's results are in `DEV_JOURNAL.md`, ask "OK to
  purge `<folder>`?"; on a yes, send the folder to the Recycle Bin (not a
  permanent delete) and note the purge in the journal. Never purge
  anything under `Documents\GP-200`.
