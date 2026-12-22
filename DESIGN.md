# Design decisions

Decisions only, each with who made it and when. Reasoning and evidence
live in `DEV_JOURNAL.md`, `HANDOFF.md` and `SURVEY.md`.

## Goal

A standalone tool that uploads IR and NAM files to Valeton pedals (GP-50
and GP-200) and keeps track of exactly what was uploaded and where, so it
can be repeated. The pedals can't send those files back. (Developer,
2026-12-21; replaces the full editor in HANDOFF.md. Why: only this
problem is unsolved, patches already have a good backup tool, and a small
tool is easier for an editor project to reuse.)

1. **Upload** IR and NAM files.
2. **Keep track** of exactly what was uploaded and where, well enough to
   repeat it.
3. **Detect**, where possible, pedal changes that don't match our record,
   and offer to ignore them, sync the pedal to our data, or resync our
   data with the pedal as far as that can be done.

"Database" in the older notes means local storage that survives and can
be restored from, not a technology: flat files or JSON are fine
(developer, 2026-12-21).

**Out of scope:** patch editing, patch storage, global settings, styles.
Patches are backed up and restored with the GP-200 & GP-50 Patch Manager.

## Decisions

| Date | Decision | By |
|---|---|---|
| 2026-12-20 | **Start fresh** rather than fork or contribute to an existing editor. Learn protocols from published GPL/MIT code (VLTN Tone Studio, gp200-studio, NamtoClo) and verify them on our pedals. Collaboration with VLTN later stays open (porting, not a git merge). | Developer (SURVEY.md, "Decision") |
| 2026-12-20 | ~~**Styles** (GP-200 only): low priority; the database carries each patch's style index and the user style names.~~ Out of scope since 2026-12-21. | Developer (SURVEY.md, "Styles") |
| 2026-12-21 | **Smaller scope:** IR and NAM uploads and their record only (see Goal). | Developer |
| 2026-12-21 | **Separate data for each pedal.** One complete folder per physical pedal, not per model, with its own originals, converted files and upload list. A file used on two pedals is stored twice. | Developer (separate data); Claude's proposal, accepted (per physical pedal, complete folder) |
| 2026-12-21 | **Keep both the original (NAM, WAV) and the converted data sent to the pedal**, as linked items, since either can change without the other. See "What is recorded". | Developer; details Claude's proposal, accepted |
| 2026-12-21 | **Storage is a plain folder:** the files plus a readable JSON list. | Claude's proposal, accepted |
| 2026-12-21 | **GP-50 first, then GP-200:** the GP-50's upload and name-read messages are already documented. | Claude's proposal, accepted |
| 2026-12-21 | **The core is separate from the screens**, so another project can reuse it. | Claude's proposal, accepted |
| 2026-12-21 | **Reuse a published NAM converter** (GPL-3.0-compatible, with credit) rather than write one. | Claude's proposal, accepted |

## What is recorded

- **Original:** the file, its fingerprint (checksum), and where it came
  from if known. Optional: someone may have only the SnapTone.
- **Converted data** (SnapTone record or IR data): the exact bytes sent,
  their fingerprint, which original they came from, and the converter and
  its version.
- **Upload:** pedal, place, name, date, and which converted data. It
  points to the converted data because that is what is on the pedal.

Restoring resends the saved bytes and never converts again silently. If
the original or the converter has changed since, the tool can say so and
let the user choose.

## Detecting changes

The GP-50 reports only names and which places are filled; the GP-200 is
not checked yet. So the tool can say "name matches", never "verified".

| Pedal compared with our record | Meaning | Options |
|---|---|---|
| Same name | Probably ours | None needed, or upload again to be sure |
| Different name | Renamed or replaced; can't tell which | Ignore, put ours back, or accept the pedal's |
| Empty, but we have a record | Deleted or reset | Ignore, put ours back, or mark it empty |
| Filled, but we have no record | Loaded by other software | Ignore, record the name as "contents unknown", or supply the file |

When the user supplies a file, the tool offers to upload it: only that
makes the record certain. Not detectable: different contents under the
same name.

## Not decided

- **Where it runs**: browser PWA (a user-chosen folder through the File
  System Access API, Chrome/Edge only) or a desktop app. Decide after
  Stage 2; the plain-folder storage works with either.
- **Language and build**: the sibling project is plain JavaScript ES
  modules with no build step; not yet decided here.
- **Write rules for uploads** (journal Q2).
- **How a physical pedal is recognised** (journal Q10).
- **A short code in uploaded names**, to make a same-name replacement
  easier to notice. Names are about 15 characters and it would show on
  the pedal. Raised by Claude, not decided (journal Q11).
- **The project's name**: "Editor" no longer fits (journal Q12).

## Stage plan (a draft to revise, not a rule)

Revised 2026-12-21 for the smaller scope. Stages may be throwaway.

1. ~~Survey existing editors~~: done 2026-12-20 (`SURVEY.md`).
2. Protocols: read the published code and our own notes for IR and
   SnapTone upload, name reads, NAM and WAV conversion, and pedal
   identity; agree the upload write rules; then verify on our pedals,
   GP-50 first.
3. The record: folder layout, JSON list, backup and restore of it.
4. Upload from the tool, recording each upload.
5. Compare the pedal with the record, and offer the options above.
6. The GP-200, wherever stages 3-5 were GP-50 only.
