# Design decisions

Decisions only, each with who made it and when. Reasoning and evidence
live in `DEV_JOURNAL.md`, `HANDOFF.md` and `SURVEY.md`.

## Goal

An editor for Valeton pedals (GP-200 and GP-50 first) whose local
database is the master copy of the pedal: the same information the tool
would have if it had just connected to the pedal, including what the
pedal can't send back (user IRs, SnapTones). (Developer, HANDOFF.md.)

What the database must give (developer, HANDOFF.md):

1. **Audit** on connect: compare pedal and database, offer to update
   either from the other, and say plainly what can be verified (read back)
   and what is only "last pushed" (IR and SnapTone contents).
2. **Work with no pedal attached**: create and edit in the database alone;
   push later.
3. **Backup and export are critical**: one-click export and import,
   designed in from the start.

## Decisions

| Date | Decision | By |
|---|---|---|
| 2026-12-20 | **Start fresh** rather than fork or contribute to an existing editor. Learn protocols from published GPL/MIT code (VLTN Tone Studio, gp200-studio, NamtoClo) and verify them on our pedals. Collaboration with VLTN later stays open (porting, not a git merge). | Developer (SURVEY.md, "Decision") |
| 2026-12-20 | **Styles** (GP-200 only; patch labels, 11 factory + 8 user-named): low priority. The database carries each patch's style index and the user style names; no early work on them. | Developer (SURVEY.md, "Styles") |

## Not decided

- **Where it runs**: browser PWA (IndexedDB / OPFS SQLite / a
  user-chosen folder through the File System Access API) or a desktop app
  (Electron or Tauri with a plain SQLite file). Decide after Stage 2/3;
  HANDOFF.md leans to a user-chosen folder plus export.
- **Language and build**: the sibling project is plain JavaScript ES
  modules with no build step; not yet decided here.
- **Write rules** for globals, styles and uploads (CLAUDE.md, "Project
  rules").

## Stage plan (a draft to revise, not a rule)

From HANDOFF.md; the end goal stays in view, stages may be throwaway.

1. ~~Survey existing editors~~: done 2026-12-20 (`SURVEY.md`).
2. Protocols we lack (IR/NAM/SnapTone upload, global settings, styles):
   now mostly *verifying published protocols* on our pedals rather than
   capturing from scratch.
3. Data model, database, backup/export.
4. Offline library: patches, NAM files, IR files, slot assignments.
5. Connect: read the pedal into the database; audit/diff.
6. Push the database to the pedal.
7. The full editor.
