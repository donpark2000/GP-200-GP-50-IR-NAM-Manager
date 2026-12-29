# Design decisions

Decisions only, each with who made it and when. Reasoning and evidence
live in `DEV_JOURNAL.md`, `HANDOFF.md` and `SURVEY.md`.

## Goal

A standalone tool that loads IR and NAM files onto Valeton pedals (GP-50
and GP-200) and keeps track of exactly what was uploaded and where, so it
can be repeated. The pedals can't send those files back. (Developer,
2026-12-21; replaces the full editor in HANDOFF.md. Why: only this
problem is unsolved, patches already have a good backup tool, and a small
tool is easier for an editor project to reuse.)

**Designed so that anyone could use it**, not only the developer
(developer, 2026-12-24). The repo is public since 2026-12-25, so
that other editor projects can take this in (developer).

1. **Upload** IR and NAM files (see the stage plan).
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
| 2026-12-21 | **Separate data for each pedal**, per physical pedal, not per model. ~~One complete folder each, with files stored twice.~~ Files shared since 2026-12-22, see "Storage layout". | Developer (separate data); Claude's proposal, accepted (per physical pedal) |
| 2026-12-21 | ~~**Keep both the original (NAM, WAV) and the converted data sent to the pedal.**~~ Replaced 2026-12-22 by "Save only the originals" below. | Developer |
| 2026-12-21 | **Storage is a plain folder:** the files plus a readable JSON list. | Claude's proposal, accepted |
| 2026-12-21 | **GP-50 first, then GP-200:** the GP-50's upload and name-read messages are already documented. | Claude's proposal, accepted |
| 2026-12-21 | **The core is separate from the screens**, so another project can reuse it. | Claude's proposal, accepted |
| 2026-12-21 | ~~**Reuse a published NAM converter** (GPL-3.0-compatible, with credit).~~ Dropped 2026-12-22, then settled 2026-12-24 with gp200-studio's, which is its author's own method (see below). | Claude's proposal, withdrawn |
| 2026-12-22 | **Save only the originals** (NAM and IR files), not the converted SnapTone or IR data: like keeping source code, not compiled files. Note which software and version did the conversion. | Developer; noting the version is Claude's proposal, accepted |
| 2026-12-22 | ~~**Build order:** tracking first, with files loaded by Valeton's software; then IR upload; then NAM upload.~~ Replaced 2026-12-23. | Claude's proposal, accepted |
| 2026-12-22 | **Each NAM and IR is stored once**, in a library shared by all pedals; each pedal has its own file saying what is in which place. See "Storage layout". | Developer; layout details Claude's proposal, accepted |
| 2026-12-22 | **A web app**, for Chrome and Edge. No install, automatic updates, any system, no separate builds. Folder trial passed in Edge, 2026-12-23 (journal, "Folder trial"). | Developer |
| 2026-12-22 | **The data is plain files in a real folder** the user chooses once; the app suggests `Documents\IR & NAM Manager` (named 2026-12-25). Not the browser's private storage, not hidden, not a database. Folder trial passed in Edge, 2026-12-23. | Claude's proposal, accepted; Documents confirmed by the developer |
| 2026-12-22 | **Back up and Restore use a single zip** of the whole folder. | Claude's proposal, accepted |
| 2026-12-22 | **A file that a pedal's record still uses can't be deleted**; the user changes the record first. | Claude's proposal, accepted |
| 2026-12-22 | **Checks:** every link leads to a file, each time the app opens; every file matches its checksum, on backup and restore. | Claude's proposal, accepted |
| 2026-12-22 | **Backups are automatic**, to a second folder the user chooses, with a "Back up now" button (replaced 2026-12-25). See "Backups". | Developer (automatic, not in the data folder); details Claude's proposal, accepted |
| 2026-12-23 | **Default folder names and places, and a settings file in the data folder**, so folders can be found again after clearing browser data. See "Finding the folders again". | Developer (default folders, remembered); details Claude's proposal, accepted |
| 2026-12-23 | **Hosted on GitHub Pages** (`donpark2000.github.io`), like the Patch Manager. The shared-host rules in `CLAUDE.md` (B8) apply. | Developer |
| 2026-12-23 | **Installable as a PWA**; installing is optional, and it also runs in a browser tab. | Developer |
| 2026-12-23 | **A short `README.txt` in the data folder**: which app it belongs to and how to back it up. | Claude's proposal, accepted |
| 2026-12-23 | **The file's name and the name on the pedal are two separate pieces of data**, both kept. If our tool ever renames on the pedal, only the second changes. A rename made in Valeton's software shows as a mismatch. | Developer |
| 2026-12-23 | **Uploads proven first**, then one app that uploads and tracks. Tested the same day; see the stage plan. | Developer |
| 2026-12-24 | **The GP-200's DST SnapTones are shown as DST SnapTone 1-5**, as Valeton's software numbers them. The records keep the pedal's own 6-10. | Claude's proposal, from the developer's screenshot |
| 2026-12-24 | **Help: a Help page for how it all works, and a few "i" buttons for what one thing on the screen is.** Written after tests 3-5. An "i" never makes up for an unclear screen. | Developer's idea; both together is Claude's proposal, accepted |
| 2026-12-24 | **Nothing touches a pedal until its own Connect button is pressed**, on a Home page like the Patch Manager's. Plugging one in, or opening the app, doesn't connect it. | Developer; the page itself is Claude's |
| 2026-12-24 | **Files loaded by other software need nothing from the user.** The words "not identified", "identify" and "record names" are gone. ~~Only a changed or missing file of ours is pointed out.~~ (Replaced 2026-12-25.) | Developer found them unclear; the solution is Claude's |
| 2026-12-24 | **NAM loading stays, with gp200-studio's converter.** Its NAMs come out louder than Valeton's; not corrected, since users adjust an amp's settings anyway. | Developer's view of the listening test; Claude's reading of it |
| 2026-12-24 | **Back up after every change, one backup a day, five days kept.** See "Backups". | Claude's proposal (Q22), accepted by the developer |
| 2026-12-24 | **No warnings about how a file may sound; a WAV that can't be an IR (over 10 seconds) is refused.** Close to what Valeton's software does is good enough. | Developer; the 10 seconds is Claude's |
| 2026-12-24 | **An "i" text closes on a click anywhere else.** | Developer |
| 2026-12-24 | **Problems are reported as GitHub issues**, as in the Patch Manager. The saved log never holds the contents of an IR or NAM. | Developer; the log rule is Claude's |
| 2026-12-25 | **Every file deleted, added or changed outside our app is pointed out**, whoever loaded it, each with its own choices. See "Detecting changes". | Developer |
| 2026-12-25 | **No "Back up now" button.** "Try again" shows only after a failed backup, since every change is backed up anyway. | Developer asked what the button was for; Claude's proposal, accepted |
| 2026-12-25 | **The app is called "IR & NAM Manager"**, and suggests folders named `IR & NAM Manager` and `IR & NAM Manager backups`. | Developer; the folder names are Claude's proposal, accepted |
| 2026-12-25 | **The app doesn't send the user's files anywhere** except to the pedal and the folders the user chooses, and the help says so. | Developer |
| 2026-12-25 | **The app can load wherever Valeton's software can**, so also over the GP-50's factory SnapTones 1-50. All 80 are listed in number order, as in Valeton's software, and the Load window says a factory one is replaced. | Developer |
| 2026-12-25 | **The repo is public before the first release**, to encourage other open-source editors to add this. | Developer |
| 2026-12-26 | **The backup folder is asked for right after the data folder, but not required.** "Continue without backups" leaves a warning on Home and the pedals' pages until a folder is chosen. See "Backups". | Developer raised it (required, or very clear); Claude's proposal, accepted |
| 2026-12-26 | **Save log is in Help only**, as in the Patch Manager: "Report a problem" saves the log and opens GitHub's form; "Save log only" just saves it. | Developer |
| 2026-12-26 | **Published on GitHub Pages as a test version**, before the release, so installing is tried from the real address. | Developer |
| 2026-12-26 | **Only one window or tab works at a time**; another says so, and carries on when the first is closed. | Claude's proposal, accepted |
| 2026-12-26 | **Publishing is started by hand**, never by a push (`.github/workflows/site.yml`). | Claude's, from the rule that nothing is published without the developer's OK |
| 2026-12-26 | **Release the USB version first, as 1.0.0; Bluetooth later.** Fixes and small usability changes stay in 1.x until new features are added. | Order: Claude's proposal; number and 1.x: developer |
| 2026-12-26 | **Two pedals of one model: one at a time.** With both connected nothing is read or sent, and a window asks to unplug one. When a second one comes or goes, the first has to be connected again. The record is picked by the names on the pedal; the user can choose another. No marker file is put on the pedal to identify it. | Developer (warn, unplug one, no marker); connecting again and picking by names are Claude's |
| 2026-12-26 | **A name already used in another place of that kind: a warning, and a button offering a free name.** Not refused. | Developer |
| 2026-12-26 | **A backup after every change**, and the "i" buttons as they are. | Claude's, accepted by the developer |
| 2026-12-28 | **The full history of each place is kept**, so an older file can be loaded again. | Claude's proposal, accepted |
| 2026-12-28 | **Plain JavaScript modules, no build step.** TypeScript or a framework would add tools to install and update. | Claude's proposal, accepted |
| 2026-12-28 | **A GP-200LT or GP-200JR is refused when connecting**, with a message. So is any other model that answers as something else. Neither was ever tried. | Claude's proposal, accepted; "any other" is Claude's |
| 2026-12-28 | **The app uses no other websites**: nothing loaded from one, nothing sent to one. "Report a problem" only opens GitHub's form. | Claude's proposal, accepted |
| 2026-12-28 | **No delete and no rename on the pedal, for all of 1.x.** | Claude's proposal, accepted |

## What is recorded

For each NAM or IR loaded:

- the original file, and its fingerprint (checksum);
- the pedal, the place, the name shown there, and the date;
- which software converted it, and its version. Conversion happens in the
  software, not on the pedal, and a new version may convert differently.

Users see NAM and IR files, as in Valeton's own manual; the converted form
is never shown as a file.

## Storage layout

Inside the folder the user chose:

```
library/
  files/            each NAM and IR, stored once
  library.json      one entry per file: checksum, original name, type,
                    where it came from, notes
pedals/
  my-gp50.json      which file is in which place
  my-gp200.json
README.txt          which app this folder belongs to, how to back it up
settings.json       the backup folder's name, and where the user says it is
```

- **A pedal file** holds the pedal's model, the user's name for it, and a
  list of places: place, file checksum, name shown on the pedal, date
  loaded, converting software and version. Adding a pedal adds a file.
- **The link is the file's checksum**, so it survives a rename and catches
  duplicates. A new version of a NAM is a different file.
- **What a model can hold** (kinds and numbers of places) is defined in
  the tool, not in the user's data. A new model is one more definition.
- **Backup is the whole folder**: a pedal file alone can't restore a
  pedal.
- **Deleting a library file** first checks every pedal file, and is
  refused while any pedal's record uses it.
- **The browser keeps only which folder to use.** Clearing its data loses
  no records; the user picks the folder again.
- If storage ever moves to a database such as SQLite: one table with a
  pedal column, not a table per pedal.

## Finding the folders again

The browser remembers both folders until its data is cleared. For the
first time, and after a clear:

1. **Fixed default names and places**, shown on the choosing screen both
   times: `IR & NAM Manager` in Documents, where the window opens, and
   `IR & NAM Manager backups` on another drive or in a synced folder. The app can't create these itself; the user
   makes them with "New folder".
2. **A small settings file in the data folder** records the backup
   folder's name and an optional note from the user on where it is ("USB
   stick"). The browser tells the app only the name.
3. **After a clear**, the user chooses the data folder; the app then names
   the backup folder and where it was, and asks for it again.

## Backups

Each backup is one zip of the whole data folder.

1. **The backup folder is chosen once**, right after the data folder and before
   anything else can be done (since 2026-12-26; before, after the first files
   were recorded). The app suggests another drive or a synced folder. The user
   can continue without one, and isn't asked again; Home and each pedal's page
   then warn "No backups are being made." with a button to choose a folder.
   An empty data folder isn't backed up: the first change makes the first backup.
2. **Automatic from then on, after every change**: a file loaded, a record
   changed, a saved file deleted. Also when the app opens, if one is still
   due. (Since 2026-12-24; before, only when the app opened.) "Try again" on
   the Backup page shows only after a backup has failed; it replaced "Back up
   now" on 2026-12-25.
3. **One a day, for the last five days with changes.** A new backup replaces
   the one from earlier the same day, once it's written and read back, and
   only if this data folder made that one.
4. **A failed backup is reported** (drive unplugged, permission lapsed),
   with the date of the last good one, and tried again at the next change.
5. **The data folder is refused** as the backup folder, and so is any
   folder inside it.

## Installed app

Installing is optional; the same page works in a tab. Taken from the Patch
Manager, which has been through real use (2026-12-26).

- **Each published version's code is in its own folder**, `v/<commit>/`, so files of two
  versions can't be mixed. `tools/make-site.js` puts the site together and gives
  `sw.js` its list of files. In the repo there's no offline copy, so a change is seen at once.
- **The offline copy is a whole version or nothing**, the NAM converter included. An
  open window keeps its own version's files, with no server, until it's closed.
- **The page comes from the network if it answers within 1.5 s**, else from the copy.
- **A new version takes over once every window is closed**, never during a load.
- **Shared host (B8):** no manifest `id`; caches start with `ir-nam-manager-`, and only
  those are deleted. `tests/offline.test.js` checks both.
- **One window at a time**, by a lock the browser holds (`src/ui/one-window.js`): two
  would overwrite each other's records. Edge and Chrome don't know of each other's.
- **To publish**, with the developer's OK: raise `src/version.js`, push, then
  `gh workflow run Site`. It runs the tests first.
- The icons are drawn by `tools/make-icons.js`.

## Detecting changes

The pedals report only names and which places are filled (read from both
of our pedals, 2026-12-23; journal, "Name check results"). So the tool can say "name matches", never "verified".

| Pedal compared with our record | Meaning | Options |
|---|---|---|
| Same name | Probably the same file | None needed; nothing is said |
| Changed: a different name | Renamed or replaced; can't tell which | Load the file on record again, put the new one's file on record instead, or ignore |
| Deleted: empty, but a file is on record | Deleted or reset | Load it again, remove it from the record, or ignore |
| Factory SnapTone (GP-50, 1-50) | As it came | None needed. If one was replaced and is back, the file on record counts as deleted |
| New: filled, but nothing is on record | Loaded by other software | Add its file to the record, or ignore |

A new file is put on record by name as soon as it's read (`isNew`), so its
later change or deletion is noticed even if the user never dealt with it.
Ignoring a new file keeps the name and drops the mark. A file known only by
name can't be loaded again: the pedals can't send files, so the user has to
supply it. If the pedal turns out to be another one of the same model, what was
just noted is taken back out of the first one's record.

"Load it again" loads our file again, once the user confirms. When the user
supplies a file for something other software loaded, only loading it again
makes the record certain. Not detectable: different contents under the
same name.

## Not decided

- **A short code in uploaded names**, to make a same-name replacement
  easier to notice. Names are 10 characters on the GP-50 and 15 on
  the GP-200, and it would show on the pedal. Raised by Claude, not decided (journal Q11).

## Stage plan (a draft to revise, not a rule)

Revised 2026-12-23 (developer: prove uploads before anything else).

1. ~~Survey existing editors~~: done 2026-12-20 (`SURVEY.md`).
2. **Can it be done?** Load an IR and a NAM on both pedals with our own code.
   Passed on 2026-12-23 as far as the pedals can report (journal, "Upload
   test results"). Sound and a power cycle: the developer's test.
3. **The app:** upload and tracking together. First version built 2026-12-23,
   in review (`REVIEW.md`).
4. ~~Decide: both kinds, IRs only, or tracking only~~: both kinds, 2026-12-24,
   from the listening test on the GP-200.
5. ~~**Finish and publish**~~: 1.0.0, 2026-12-28. Help for people new to the app (developer,
   2026-12-24; see "Decisions"; built the same day, in review), installable, on
   GitHub Pages.

The code: `src/core` (no screens, reusable), `src/ui`, `src/vendor` (the
converter), `src/dev` (fake pedals and folder). `index.html?fake` runs with
fake pedals. `check.html` is the read-only name check, not published; since 2026-12-28 it also
reads a GP-50 by Bluetooth, a trial set aside on 2026-12-28 (`src/core/ble-midi.js`; journal Q27).
