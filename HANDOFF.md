# Valeton Pedal Editor: handoff (written 2026-12-20)

> **The goal below was replaced on 2026-12-21** by a smaller one: uploading
> IR and NAM files and keeping track of them. See `DESIGN.md`. This file is
> kept as the record of where the project started.

Read this first. It was written at the end of a long session in the
GP-200 & GP-50 Patch Manager project, so you start with the reasoning, not
just the files. Nothing here is built yet. This folder is empty apart from
this file; it is not yet a git repository.

## Goal (the developer's, may change as we learn)

An editor for Valeton pedals (GP-200 and GP-50 first) that keeps its own
**local database of everything it has put on, or read from, the pedal**, so
the pedal's contents can be reproduced, even for things the pedal won't give
back. Final state, not a sequence of actions: the same information the tool
would have if it had just connected to a real pedal.

Why: Valeton's desktop software can upload IR files and SnapTone/NAM
captures but cannot download them from the pedal, and a `.prst` patch file
does not contain them. Lose the pedal's memory (factory reset, replacement)
and they are gone unless the user kept the files and remembers which slot
each was in. The same applies to anything else the editor can change that is
not in a patch (global settings, styles, ...: whatever Valeton's software
supports). Valeton's software *can* read styles and global settings back.

Ideas the developer sent Valeton (no answer yet): a local database of every
IR/NAM/SnapTone upload with its slot, and a fuller database mirror of what
the desktop app edits. The developer would build it himself, with Claude, if
nobody else does.

## What the developer wants from the database

1. **Audit**: when the editor connects, compare the pedal with the database
   and offer either "update the pedal from the database" or "update the
   database from the pedal". Changes made by other software or on the pedal
   itself are expected. Only things that can be read back can be audited;
   for IR/NAM/SnapTone the database can only say "last pushed", so the app
   must say plainly which items it can verify and which it cannot.
2. **Work with no pedal attached**: create and edit patches (and everything
   else) in the database alone; push later.
3. **Backup and export are critical** (developer). The database is the
   master copy, so one-click export/import, designed in from the start.

## Plan: stages with an end goal (a draft to revise, not a rule)

The developer likes a multi-stage plan with the end goal always in view.
Stages may be throwaway exploration; the goal may change as we learn.

1. Survey existing open-source editors (license, activity, whether they do
   NAM/IR upload, tests) and decide: fork, contribute, or start fresh.
2. Learn the protocols we lack: IR/NAM/SnapTone upload, global settings,
   styles. Throwaway tools are fine. Check the survey first: someone may
   have published them.
3. Data model, database, backup/export.
4. Offline library: patches, NAM files, IR files, slot assignments.
5. Connect: read the pedal into the database; audit/diff.
6. Push the database to the pedal.
7. The full editor.

## Where it runs: not decided

Browsers can hold a database: IndexedDB; OPFS (SQLite compiled to
WebAssembly runs there); in Chrome/Edge the File System Access API lets the
user pick a folder the app reads and writes (a real `.sqlite` or JSON file
the user can copy). Web MIDI is already Chrome/Edge-only, so that costs
nothing extra. Limits: browser storage belongs to one site on one browser
profile, can be wiped by clearing site data, and is evicted under pressure
unless `navigator.storage.persist()` is granted (an installed PWA helps).
A desktop app (Electron or Tauri) gives a plain SQLite file and still has
Web MIDI, but needs installing and a release per platform. Decide after
the survey; a user-chosen folder plus export is the likely web route.

## Forking an existing editor, if one fits

Check the license first (no license = no copying; GPL = your changes GPL).
Contact the owner first: an issue/discussion describing the idea, asking if
they want it. A fork plus pull requests is the usual route (write access to
their repo is only for people they trust). A database changes an editor's
core, so plan for a long-lived fork: keep their license and credit, rename if
it diverges a lot.

## What exists in the sibling project (reuse, with care)

Sibling folders under `..\` (all under `Valeton-Pedal-Support`):

- `GP-200-GP-50-Patch-Manager` (GitHub donpark2000/GP-200-GP-50-Patch-Manager,
  live at https://donpark2000.github.io/GP-200-GP-50-Patch-Manager/). A plain
  JavaScript ES-module PWA, no build step, 429 tests (`npm test`), fake pedals
  for the test suite. `src/core/` (no DOM): `sysex.js`, `device.js`,
  `pedals.js`, `gp200-pedal.js`, `gp50-pedal.js`, `prst.js`, `slots.js`,
  `skeleton.js`, `template.js`, `upload.js` (restoring patches),
  `export.js`, `zip.js`/`unzip.js`, `midi-error.js`, `offline.js`, `log.js`;
  `src/core/gp50/` (GP-50 protocol, writer, converter, effect map).
  It reads and writes **patches only**. It never touched IR/NAM, globals,
  styles or firmware.
- `GP-200-Patch-Manager` (the original Python CLI): `PROTOCOL.md` and
  `PROTOCOL_NOTES.md` are the protocol spec for patch read/write.
- `GP-200-Patch-Manager-Web`: the older GP-200-only web app, superseded.
- That project's `DEV_JOURNAL.md` is long; `DESIGN.md`, `RULES.md` and
  `CLAUDE.md` there hold its decisions and rules. Read them for method,
  not as rules of this project.

**Licence:** that code is GPL-3.0-only. Code copied into a new repo has to
stay GPL-compatible, and a cloned third-party project's license governs.

## Hardware knowledge worth carrying over

- GP-50 firmware bug: the pedal drops the eight expression-pedal records
  (0x2003-0x200A) when a patch is written, whoever sends it. Reported to
  Valeton; the app carries the setting in the file anyway.
- Web MIDI on Android Chrome works after a stored denial is reset in site
  settings; the pedal needs a USB OTG adapter on a micro-USB tablet (not
  tested with a pedal yet).
- The pedals have USB 2.0 Type-C ports. Pedal firmware at last test: GP-200
  1.8.0, GP-50 1.1.0. GP-200LT/JR accepted as GP-200s but never tested.
- A patch is what is in a numbered slot (say "patch" and "slot" for those).
- Unknown here: the IR/NAM/SnapTone upload commands, global-settings and
  style commands. Capturing Valeton's own desktop software is the likely
  route (the developer has it; nothing captured yet).

## How the developer likes to work (from the other project; confirm which
## carry over: rules come from the developer, do not infer new ones)

- Start of session: load the `software-project-standards` skill (and its
  `WEB-UI.md` for a web UI); read this file and the journal's latest status;
  report where things stand and why; wait for a go-ahead.
- Debug log with every feature; a test with every feature (fake the pedal;
  no hardware in the automated suite); one command runs the suite; hermetic
  tests; a running journal with evidence; test output outside the repo in a
  dated session folder, purged to the Recycle Bin with the developer's OK.
- No more words in the app than Valeton's own software; no screen that
  leaves contradictory state.
- Suggest model and effort before new work; say when a session is long;
  commit and push, journal status entry, before a fresh session.
- Quiet bug fixes (no public posts about individual bugs).
- Writes to a pedal only after the user confirms, in the app. **The old
  project's limits (patch writes only, never firmware, global settings or
  unknown commands) do not cover this project. Writing globals, styles and
  uploads is riskier; set the rules with the developer before any write.**
- Set up in this folder first: `git init`, a `CLAUDE.md` from
  `..\..\ai-dev-practices\templates\CLAUDE.md`, a journal, a private GitHub
  repo, then the stage plan above.

## First steps for the new session

1. Load the standards skill; read this file; summarise back; ask for the
   go-ahead (and suggest the most capable model at higher effort for the
   survey and planning).
2. Stage 1: the survey. Read-only. Report license, activity, NAM/IR upload
   support and tests per candidate repo, with a recommendation.
