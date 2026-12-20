# Notes for Claude

This repository is the **Valeton Pedal Editor**, started on 2026-12-20.
It is an editor for Valeton pedals (GP-200 and GP-50 first) built around
a local database that is the master copy of everything on the pedal,
including what the pedal can't send back (user IRs and SnapTones).
`HANDOFF.md` holds the founding goal and reasoning; `SURVEY.md` holds the
Stage 1 survey of existing editors and the decision to start fresh.

## Starting a session

Do this at the start of every session, before anything else, without
being asked (the developer's first message may just be "start"):

1. Load the `software-project-standards` skill (once a web UI is chosen,
   also read its `WEB-UI.md`).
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

## Project rules

- **Rules come from the developer.** Claude doesn't add a rule, limit or
  step by inference; it proposes one and waits for a yes. Each rule here
  says who set it. (Carried over from the sibling project, 2026-11-25;
  HANDOFF.md asks to confirm which of that project's rules carry over.)
- **Writes to a pedal only after the user confirms, in the app**
  (developer, via HANDOFF.md).
- **No write to a pedal of any kind (patches, global settings, styles,
  IR/SnapTone uploads) until the write rules are set with the developer.**
  The sibling project's limits (patch writes only; never firmware, global
  settings or unknown commands) do not cover this project; writing
  globals, styles and uploads is riskier (developer, via HANDOFF.md).
- **Licence: GPL-3.0** (`LICENSE`, copied from the sibling project).
  Code copied from elsewhere must be GPL-3.0-compatible (GPL-3.0, MIT,
  ...), with its notice and credit kept; code with no licence is never
  copied. Facts learned from others' code or docs go in our notes in our
  own words. (Developer, 2026-12-20.)
- Where the app runs (browser PWA or desktop) is **not decided**; see
  `DESIGN.md`.

## Files: repo vs. test output vs. keepers

| Place | Holds | Lifetime |
|---|---|---|
| `C:\Users\dpark\Documents\SW-Projects\Valeton-Pedal-Support\Valeton-Pedal-Editor\` (this repo) | code, tests, docs, journal only | permanent (git) |
| `C:\Users\dpark\Documents\GP-200\` (`Backups`, `IR`, `GP-200 Nam`, `Reference`, ...) | the developer's real backups, IR and NAM files, reference reports | permanent, the developer's |
| `C:\Users\dpark\Documents\SW-Projects\Valeton-Pedal-Support\Valeton-Pedal-Editor-testing\<date>_<topic>\` | one test session's files: captures, exports, logs | disposable |

Each project keeps its own testing folder, since work may be under way
in several projects at once (developer, 2026-12-20). This one's is
`Valeton-Pedal-Editor-testing`; the sibling project's is `GP-200-testing`.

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
