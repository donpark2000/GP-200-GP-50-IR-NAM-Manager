# Rules from the old project, for review

Every rule in the GP-200 & GP-50 Patch Manager, to decide which carry
over to this project. Sources: that project's `RULES.md`, `CLAUDE.md`,
`DESIGN.md`, and Claude's memory there. That memory lives outside the
repo, in a separate folder per project, so none of it reaches sessions
here unless it's written into this repo or copied across.

The "Old source" column says who set each rule there. The "Suggestion"
column is **Claude's suggestion only**; nothing here is a rule until you
decide. Mark each row: keep, change, or drop.

Already in this project's `CLAUDE.md` (developer, 2026-12-20): the
session-start routine, the working standards, "rules come from the
developer", confirmation in the app before a pedal write, no pedal writes
until the write rules are set, GPL-3.0, the files/testing-folder/purge
rules, and each project having its own testing folder.

## Review 2026-12-20 (developer)

**"I like almost everything."** Every suggestion is accepted, except these:

- **A14:** the rule must say what the memory note said: compare the
  loaded skill with the repo copy at session start, and say if they
  differ. The row now gives it in full.
- **B3:** slots hold patches, nothing else; "patch slot" is fine where it
  helps. The suggestion to extend "slot" to IRs and SnapTones is dropped.
- **B7:** flexible on tools and languages, to suit the job, as long as
  they're free and compatible with GPL-3.0.
- **C3** and **C4:** as suggested, *for now*. The developer will say when
  it changes, e.g. while getting patches ready for a gig.

All of these are now in `CLAUDE.md`, "Rules". The working-together
rules (A1-A12, A14-A18) then moved to the developer's personal
`C:\Users\dpark\.claude\CLAUDE.md`, which applies to every project
(developer, 2026-12-20); A13 stays here.

**A15-A18** are old memory notes that Claude missed when it first wrote
this list, added after the review. The developer confirmed all four on
2026-12-20 ("Confirm all four"); the review is complete.

## A. How we work together

| # | Rule | Old source | Suggestion |
|---|---|---|---|
| A1 | Commit and push to the branch; never merge or publish without your OK | Developer, 2026-10-02 | Keep |
| A2 | Before a fresh session: status entry in the journal, commit, push (and publish, with OK) | Developer, 2026-10-04 | Keep |
| A3 | Claude says once, at a break, when a session is getting long | Developer, 2026-10-01 | Keep |
| A4 | Claude suggests a model and effort before new work | Developer, 2026-11-23 | Keep |
| A5 | Reuse your commands and names; when changing, say what changed and why | Developer, 2026-10-01 | Keep |
| A6 | Ask questions as they arise and close them as they come up; the open list holds only what you chose to put off, plus technical unknowns | Developer, 2026-10-02; 2026-12-06 | Keep |
| A7 | Building work: Claude builds a whole version on its own calls and hands over one review file, each item self-contained; asks mid-build only when blocked | Developer, 2026-10-01 to 2026-12-08 | Keep |
| A8 | Work through a stage without approval at each step; report at its end, or when your hands, ears or a decision are needed | Developer, 2026-11-22 | Keep |
| A9 | Set the goal and pass criteria before each round of tests | Developer, 2026-10-01 | Keep |
| A10 | Review the rules at each milestone (end of a stage), not only when one gets in the way; rules set early get too strict | Developer, 2026-11-25 | Keep, with this file as the first review |
| A11 | Docs kept in sync with the code | Developer, 2026-12-12 | Keep |
| A12 | Quiet bug fixes: no public posts about individual bugs | Developer (HANDOFF.md) | Keep |
| A13 | A monthly survey of what's new for the GP family (apps, firmware, tools), re-checking known projects | Developer, 2026-12-09; 2026-12-11 | Change: one survey serving both projects, rather than two |
| A14 | The standards skill's source is the `ai-dev-practices` repo. Commit any skill change there, from whichever project, and remind the developer to upload the zip. At session start, compare the loaded skill with the repo copy and say if they differ | Old memory "ai-dev-practices repo", 2026-10-06 to 2026-10-10 | Keep, worded in full (developer, 2026-12-20) |
| A15 | You work across days with no easy way to look back: restate earlier decisions briefly (what, why, when) and point to where they're written | Old memory, developer 2026-11-25 | Keep. *Missed in the first list; confirmed 2026-12-20* |
| A16 | Before asking you to look in a folder, tidy it; short file names with the distinguishing part at the front | Old memory, developer 2026-11-25 | Keep. *Missed in the first list; confirmed 2026-12-20* |
| A17 | Each step of a hardware test plan starts with what it checks; steps Claude does alone say so | Old memory, developer 2026-12-10 | Keep. *Missed in the first list; confirmed 2026-12-20* |
| A18 | Waiting or scheduled items (a reply, the monthly survey) aren't repeated in replies until due or something arrives | Old memory, developer 2026-12-12 | Keep. *Missed in the first list; confirmed 2026-12-20* |

## B. How the app looks and behaves

| # | Rule | Old source | Suggestion |
|---|---|---|---|
| B1 | App text no more verbose than Valeton's own software; no piling on safety warnings | Developer, 2026-12-08 ("standing rule") | Keep |
| B2 | Never show a screen with ambiguous or contradictory state; on a one-action screen, everything shown relates to that action | Developer, 2026-12-08 ("standing rule") | Keep; it matters even more for the audit screen |
| B3 | "Slot" is a numbered place, "patch" is what's in it, in messages, screens and Help | Developer, 2026-11-22; 2026-12-08 | Keep. **Developer: slots hold patches only**; "patch slot" is fine |
| B4 | A file's pedal is decided by its content, never its name | Claude, agreed 2026-11-22 | Keep |
| B5 | Damage means anything that changes how a patch plays | Developer, 2026-10-01 | Change: widen to "anything that changes how the pedal plays" (globals, IRs, SnapTones) |
| B6 | Nothing loaded from other sites; the only thing sent is anonymous usage counts | Developer, 2026-10-10 | Decide later, with the platform (Q1). Keep it unless a feature such as TONE3000 needs otherwise |
| B7 | Plain JavaScript ES modules, no build step; core code has no DOM/UI | Not traced; confirmed 2026-12-09 | **Developer: flexible**: whatever suits the job, free and GPL-3.0-compatible |
| B8 | Apps on the shared GitHub Pages host keep their own names: no manifest `id`, own cache/storage prefix, a test for it | Developer, 2026-12-14 (for every future project there) | Keep, if this app is hosted there |
| B9 | GP-200LT and GP-200JR accepted as GP-200s, untested, and the app says so | Developer, 2026-12-09 | Keep for patches. Decide separately for uploads: VLTN lists their SnapTone slots as unknown |
| B10 | GP-5, GP-100, GP-150, GP-180 out of scope: no pedal to test | Developer, 2026-12-09 | Keep |

## C. Writing to the pedal (rethink: HANDOFF.md says these don't cover this project)

| # | Rule | Old source | Suggestion |
|---|---|---|---|
| C1 | Patch writes only: never firmware, global settings or unknown commands | Claude, agreed 2026-11-22 | Replace with new write rules (journal Q2). Keep "never firmware". Uploads, globals and style names get their own rules |
| C2 | Never find out what a command does by sending unknown commands to the pedal | Part of C1 (old journal Q21) | Keep. Learn commands from captures of Valeton's software or from published code, never by trial |
| C3 | No patch on either pedal is precious; a factory reset is acceptable; Claude's runner may write patches to any slot without asking | Developer, 2026-11-25 | **Developer: holds, for now** (including IR/SnapTone places and globals); may be turned off, e.g. getting patches ready for a gig |
| C4 | No backup before a run; ask first if one seems worth it | Developer, 2026-11-25 | Change: back up before writing globals, since that's cheap and they're readable. IRs and SnapTones can't be backed up, so the database is the backup. **Developer: for now**, same proviso as C3 |
| C5 | Before a write run, check both usage limits; start only if the run can finish in both | Developer + Claude, agreed 2026-11-25 | Keep for long runs. Uploads are probably short |
| C6 | Overwrite only a patch that matches a backup; otherwise stop and ask (can be overridden by your explicit instruction) | Developer, 2026-11-25 | Keep the idea for the push-from-database step (Stage 6): ask when the pedal differs from what the database last saw |
| C7 | Reads: one per patch, re-read only on a timeout or failed check, up to 3 | Not traced; confirmed 2026-12-09 | Keep as a starting point |
| C8 | Restore: one read-back compare; no automatic rewrites, the user decides | Not traced; confirmed 2026-12-09 | Keep |
| C9 | GP-50: an unacknowledged patch is sent again, up to 3 times; any other problem stops the run | Developer, 2026-11-25 | Keep for patches; decide again for uploads |
| C10 | Stop and report if a pedal stops answering or something changes that shouldn't | Claude, agreed 2026-11-22 | Keep |
| C11 | Pedal I/O: remove a step only when hardware proves it unneeded (reliability over speed) | Developer, 2026-10-01 | Keep |
| C12 | Write-timing tests use scratch slots 64-A to 64-D only | Not traced; confirmed 2026-12-09 | Keep for GP-200 patch tests; pick scratch IR and SnapTone slots too |
| C13 | The web app writes only from its Restore and Template screens | Developer, 2026-10-02 | Drop: this app's purpose is writing from the database. Confirmation in the app (already in CLAUDE.md) stays |

## D. Specific to the old project (suggest drop)

| # | Rule | Old source |
|---|---|---|
| D1 | The CLI is the reference implementation; its PROTOCOL files are the spec | Not traced; confirmed 2026-12-09 |
| D2 | Conversion rules (general and "good enough", every patch gets a copy, stand-ins, unknown effect codes, CTRL handling, sound-test rules) | Developer, 2026-11-26 to 2026-12-07 |
| D3 | The CLI and the old web app are superseded | Developer, 2026-12-12 |
| D4 | Publish from `main` only | Not traced; confirmed 2026-12-09 |
| D5 | Move Web-Games sessions to their folder | Developer, 2026-10-04 |
| D6 | Speed goal: don't offer to drop fast restore | Developer, 2026-10-01 |

D1's protocol files still serve as the patch-protocol reference here. That
makes it a source, not a rule.

D4 would come back as A1 ("never publish without OK") if this app is
published.

## Set aside: patches, global settings and long write runs

Moved here from `CLAUDE.md` on 2026-12-28 (developer), word for word. They apply
to nothing while the app only loads IRs and SnapTones. The parts that do apply
to those stayed in `CLAUDE.md`.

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
- **Reads:** one per patch, re-read only on a timeout or failed check, up
  to 3 times (C7). **Restore:** one read-back compare, no automatic
  rewrites; the user decides (C8). **GP-50 patch writes:** an
  unacknowledged patch is sent again up to 3 times; any other problem
  stops the run (C9). **Stop and report** if a pedal stops answering or
  something changes that shouldn't (C10).
- **Write-timing tests** use the GP-200's scratch slots 64-A to 64-D;
  scratch IR and SnapTone places to be chosen (C12).
