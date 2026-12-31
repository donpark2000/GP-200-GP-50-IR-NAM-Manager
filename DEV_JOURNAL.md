# Dev journal

A running record of decisions, findings, and open questions, newest at the
bottom. Findings record **evidence**: what was tested, what was observed,
and what it does and doesn't prove.

Earlier protocol knowledge lives in the sibling project
`..\GP-200-GP-50-Patch-Manager` (its `DEV_JOURNAL.md`, and the CLI repo's
`PROTOCOL.md` / `PROTOCOL_NOTES.md`). This journal records what's new here
and points there rather than copying.

## Open questions

- **Q30. Should the app load NAMs into the GP-200's new NAM slots?** Raised by the developer,
  2026-12-31. **Waiting (developer, 2026-12-31):** no update of our GP-200 for now; look at each survey
  whether someone has published how the slots are loaded. Firmware 1.9 adds "NAM Slot 1-10", in AMP only, for "NAM A2 Lite" files without
  conversion; the 10 SnapTones stay (Valeton's 1.9.3 manuals; review in Live Pedal Control's
  `HANDOFF.md`, "GP-200"). Not installed: our GP-200 is on 1.8.0.
  - **Not known:** the messages that load a slot and read its name; whether loading IRs and SnapTones is
    unchanged on 1.9; whether the update keeps them. No published code for the stock slots found on
    2026-12-31 (GitHub, eight GP-200 projects). The 32 NAM slots of Goaltoday's and similar mods are
    another firmware with its own messages: never to be sent to a stock pedal.
  - **To find out:** a USB capture of Valeton's editor 1.9 loading an A2 file, as the rules ask (C1, C2).
  - **Files:** an A2 download holds a full (8 channels) and a Lite (3 channels) model, and our reader knows both. Of
    the 10 NAMs in the developer's `GP-200 Nam` folder one is A2 (`Jcm800.nam`), nine are A1. What Valeton's
    editor does with an A1 file for a slot isn't known.
  - **Would change:** a third kind of place, for the GP-200 only; reading, loading, the record, the help; and
    telling a pedal without the slots from one with them.
- **Q28. Why did the browser refuse the backup folder once?** See the same entry. Watch for it.
- **Q24. Why did SnapTone 56 (`Val Amp`) survive the GP-50's factory reset?** See
  "Factory reset of the GP-50". Really there: Valeton Suite and the pedal show it too.
  Not our way of sending: `Own Amp` was sent the same way, one place lower and
  seconds before, and was cleared. Left alone for now (developer), but not
  dismissed: with the cause unknown, this may not be its only symptom. Clues to
  collect when convenient: can Valeton Suite delete it, does SnapTone 56 then load
  and clear normally, and does another reset leave anything behind? Watch for
  anything else odd on the GP-50 after loads by our app. (2026-12-25.)
- **Q6. GP-50 NAM formats**: drewmerc302 says A1 only; VLTN converts A1
  and A2 to SnapTone; may agree (conversion happens before upload).
  (2026-12-20.)
- **Q11. Add a short code to uploaded names?** It would make different
  contents under the same name easier to notice, but names are short (10
  characters on the GP-50, 15 as read from the GP-200) and it would show on
  the pedal. (2026-12-21.)
- **Next monthly survey, about 2027-01-09:** leads are collected in
  `SURVEY.md`, "For the next survey". Not to be raised before then.

## Resolved

- **Q29. A GP-200LT or GP-200JR** is refused when connecting, as soon as it says what it is
  (developer, 2026-12-28; entry "The answers, and 1.0.0").
- **Q15. Other websites:** the app uses none (developer, 2026-12-28; `CLAUDE.md`, "The app").
  Checked that day: the only outside address in the code is GitHub's issue form.
- **Q26. The app open in two windows at once** could undo records. Now only one window or
  tab works at a time (developer's yes, 2026-12-26; `src/ui/one-window.js`). Not covered:
  Edge and Chrome open on the same data folder.
- **Q25. Must the user choose a backup folder?** No, but the app asks right after the
  data folder, says what going without means, and warns until one is chosen
  (developer, 2026-12-26; entry "The backup folder is asked for first").
- **Q2. Write rules for loading IRs and SnapTones.** Confirmed by the developer,
  2026-12-25 (`CLAUDE.md`, "Writing to the pedal"): load only, into any place Valeton's
  software allows. For the GP-50's factory SnapTones: our load works, and a factory
  reset brings the original back (entries of that day).

- **Q12. A new project name?** The repo is `GP-200-GP-50-IR-NAM-Manager`
  (developer, 2026-12-23). The app is "IR & NAM Manager", and suggests the folders
  "IR & NAM Manager" and "IR & NAM Manager backups" (developer, 2026-12-25).

- **Q23. Say so when a file is usable but doubtful?** No warnings (developer,
  2026-12-24). A NAM that converts poorly or a clipped IR: we needn't do better
  than Valeton's software, close to it is good enough, and anyone using a
  SnapTone tests and adjusts it before saving a patch. What Valeton's software does
  with such files isn't known, and wasn't checked. A WAV that we know isn't an
  IR is refused, not warned about: longer than 10 seconds (Claude's limit; the
  one real IR here is 0.5 s). A shorter recording that isn't an IR still loads.

- **Q22. Back up after every load, and keep one backup per day?** Yes, and
  after every other change too (developer, 2026-12-24; `DESIGN.md`,
  "Backups"; entry "Backups after every change").

- **Q21. What form should the help take?** A Help page plus a few "i" buttons,
  written after tests 3-5 (developer, 2026-12-24; `DESIGN.md`).

- **Q20. Does our NAM conversion sound right, and does the GP-50 treat the
  data like the GP-200?** Yes, by the developer's ear, with one NAM. GP-200:
  close to Valeton's once turned down. GP-50: the same, with at most a very
  slight volume difference. (Resolved 2026-12-24; entry of that date.)

- **Q3. Do the published upload protocols work on our firmware?** Yes, on
  the GP-50 (1.1.0) and GP-200 (1.8.0): 10 of 10 uploads taken, 2026-12-23
  ("Upload test results"). Sound is Q20.

- **Q19. Why was the GP-200's current patch silent after the name check?**
  Not our reads, as far as could be tested; dropped as not worth pursuing
  (developer, 2026-12-23). Seen once: the open patch made no sound, others
  were normal, and so was that one after switching away and back. Then, with
  Valeton's software closed, the patch had sound before and after each of
  three more reads. Loading files with Valeton's software is the likely
  cause (developer's guess), not proven. If it comes back, look at what
  Valeton's software did just before.
- **Q4. Can the pedal report anything about an IR or SnapTone besides its
  name?** No, only loaded or not. The GP-200's checksum field read 0 for a
  loaded IR and a loaded SnapTone on our own pedal ("Name check results",
  2026-12-23).
- **Q14. How does the pedal's name follow from the file name?** Seen for
  one IR and one NAM on each pedal; the table is in "Name check results"
  (2026-12-23). How Valeton's software
  treats other characters isn't known, but the pedals themselves keep every
  sign our app allows, exactly (2026-12-24, "Results of the run").
- **Q18. Do our pedals answer the name reads as published?** Yes, with two
  corrections: how the GP-50 names empty SnapTones, and that its NAM names
  keep spaces ("Name check results", 2026-12-23).

- **Q10. Does a pedal report anything that identifies the physical unit?**
  Nothing usable found: the model only. The USB serial looks like a fixed
  date per model, and a web app can't read it over Web MIDI (2026-12-23
  entry, with what isn't proven).
- **Q13. What does the GP-200 report about its IRs and SnapTones?** For
  each place, a filled/empty flag and the name, one request per place
  (2026-12-23 entry).
- **Q17. How does a user find their folders again after clearing browser
  data?** Fixed default names and places, plus a settings file in the data
  folder that names the backup folder (developer, 2026-12-23; `DESIGN.md`,
  "Finding the folders again"). The app gets only a folder's name from the
  browser, never its path. The developer suggested a config file such as
  `.V_Pedal_config`; a web app can read files only in a folder already
  chosen, so it goes inside the data folder.
- **Q16. Does the chosen-folder storage work well enough in practice?**
  Yes, in Edge 160: remembered across restarts, asked once more and then
  never, and all data back after clearing browser data (trial, second
  run, 2026-12-23). Not tried: Chrome, and a removed backup drive.
- **Q1. Where does the app run: web app or desktop?** A web app, for
  Chrome and Edge, with its data in a folder the user chooses (developer,
  2026-12-22). Reasoning: "Web app, with its data in a folder" below.
  Reopened if the trial (Q16) goes badly.
- **Q5 (do VLTN backups include IR/SnapTone files and globals?) and Q7
  (GP-200 style rename command)** (2026-12-21): closed unanswered. Q7 is
  out of scope; Q5 mattered for choosing between editors, and that choice
  is made.
- **Q27. Bluetooth for the GP-50: build it, and does it work on the developer's tablet?** Not in this app
  (2026-12-28): the developer finds it not so important for IRs and SnapTones. It reads names on the PC, only
  after pairing mode is switched on, with retries. Never tried on the tablet. It matters for live control (Q9).
- **Q9. A live-control screen: build it, and when?** (2026-12-21,
  developer.) A separate project, started later, not part of this editor.
  Everything found so far, with adapters for the GP-200, is in
  `..\Live-Pedal-Control\HANDOFF.md` (a local folder, not in git). The
  proposed exception to "writes only after the user confirms" goes with
  it; this project's rule is unchanged.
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
idea, in a discussion post (their issue config sends ideas to Discussions
first). Recorded in `DESIGN.md`.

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

Reviewed with the developer 2026-12-28. The accepted ones are in the skill (`ai-dev-practices`, 517d616), each
marked experimental, with its evidence in `REGISTER.md`: which route a success took; a field's name isn't
evidence; a web app's files as one set; what a screen shows; read the older project's notes first. Dropped: look
before creating a file (Claude's tools enforce it).

**Keep watching:**

- **Hands-on test steps that tick themselves.** When the test tool can see a step happen, it marks it done and
  shows the next one, and prepares exact names and places itself. *Evidence:* in the folder trial's first run a
  dense list of steps ended with "all done", while the log showed no restart at all, so three of six went untested.
- **Start a wait's clock from the moment it matters** (2026-12-23).

## 2026-12-20: Status (superseded 2026-12-21)

- **Done:** Stage 1 survey (`SURVEY.md`); decision to start fresh;
  project set up and pushed.
- **Posted 2026-12-20** (developer): VLTN discussion
  <https://github.com/grzmol/VLTN-Tone-Studio/discussions/154> (Ideas),
  from Claude's draft as edited by the developer (draft file removed 2026-12-25). No reply
  expected on any timescale; check it in the monthly survey.
- **Rules reviewed** (developer): carried into `CLAUDE.md`, "Rules";
  A15-A18 confirmed later the same day (Q8, Resolved). Working-together rules moved to the
  personal `C:\Users\dpark\.claude\CLAUDE.md` (developer: "Yes, move
  them"), so they apply in every project; this repo's CLAUDE.md points
  there.
- **Next** *(replaced by the 2026-12-21 status at the end)*: Stage 2
  planning. Read the published IR/SnapTone/globals
  protocol code (VLTN, gp200-studio, NamtoClo, drewmerc302's `re/`) and the
  sibling journal's Q21 material, list each protocol with its source and
  confidence, and agree the write rules (Q2) before any hardware test.
- **Added 2026-12-21:** when to capture traffic (next entry). The
  live-control idea is now a separate, later project (Q9, Resolved).

## 2026-12-21: Live control idea; when to capture traffic

**The idea** (developer): a simple touch screen (tablet or laptop, over
Bluetooth for the GP-50) for changes while playing, like having more
footswitches: modules on/off, then a few sliders (patch volume, perhaps
one per module). Single touch; no naming or saving. MIDI or SysEx, either
is fine. Valeton's app needs too much interaction for this.

**Decision** (developer): capture traffic from Valeton's software only
when we find a control Valeton has that we don't know how to read or set.
Examples given: naming user styles on the GP-200 (Q7), global settings
(where the published code falls short). No capture session for its own
sake.

**What was found** (read from manuals and web pages; nothing sent to a
pedal):
- **GP-50 control codes** (official manual, firmware 1.0.5, pp. 52-53; the
  developer's pedal is on 1.1.0): CC0 patch, CC1 master and CC7 patch
  volume, CC24/25 patch down/up, CC28 patch/stomp mode, CC48-57 the ten
  modules on/off (NR, PRE, DST, NS, AMP, CAB, EQ, MOD, DLY, RVB), CC58
  tuner, CC59-67 looper, CC69/70 CTRL 1/2, CC73-75 tempo, CC92-96 drums.
  No codes for effect knobs. MIDI sources in its settings: the MIDI jack
  and USB only.
- **Bluetooth takes SysEx, not control codes**, per rvalladares.com's
  GP-50 guide (`gp5/gp50-bt-chocolateplus`). Its `gp5/sysex.php` lists
  codes for modules on/off, patch select and patch volume; none for the
  looper or tuner. Not tested here.
- **Effect parameters:** `helvecioneto/gp5-wc` (GP-5, Bluetooth; README
  says MIT, the repo Apache-2.0) has a change-parameter message. It
  re-reads the patch when the pedal announces a patch change. Not
  confirmed for the GP-50.
- **GP-200:** only the GP-200LT manual was read; similar codes, with bank
  and Program Change for patches and three quick-access knobs.
- **Existing apps:** TouchOSC (build your own layouts), BLE MIDI Engineer
  (Android, SysEx buttons), MIDI Patch (iOS). None found that shows the
  current patch's own effects on a GP-50.

**Capture method, when needed:** USB: Wireshark with USBPcap (free,
Windows; neither pedal is sent anything). Bluetooth: Android's "Bluetooth
HCI snoop log", opened in Wireshark; it logs every Bluetooth device, so
disconnect the others and turn it off afterwards. One action at a time,
repeated three times, then only the value changed. Not tried yet.

**Undocumented codes are not tried on a pedal:** the existing rule (C2)
stands. On the GP-50 a read and a write differ by one byte (0x12 / 0x11).

## 2026-12-21: Smaller scope: track IR and NAM uploads

**Decision** (developer): not another patch editor. The tool uploads IR
and NAM files, keeps track of exactly what was uploaded and where, and
detects differences where it can, with options to ignore, sync the pedal
to our data, or resync our data with the pedal.

**Why** (developer): tracking these uploads is the one problem no one has
solved; patches already have a good backup and restore tool (the Patch
Manager); a standalone tool that does one thing is easier for an editor
project to reuse. "Local database" never meant a technology; flat files
or JSON are fine.

**How it fits:** a patch holds only the number of its IR or SnapTone, so
putting each file back in its old place makes restored patches right
again. Closest existing feature: VLTN's link from a TONE3000 download to
one pedal location, where a new link replaces the old (`SURVEY.md`).

**Where NAM conversion happens** (developer's question): in the software,
not on the pedal.
- GP-50: `IR_SNAPTONE_BACKUP_REPORT.md` (static analysis of firmware
  1.1.0; nothing sent to a pedal) says the pedal never receives the .nam
  or .wav, only a 2,696-byte SnapTone record or 2,048 bytes of IR data,
  which it stores unchanged.
- GP-200: gp200-studio converts NAM in the browser before upload
  (`SURVEY.md`), which points the same way. Not checked on our pedal.

So the original and the converted data can change independently (a new
NAM version; a new converter), and both are kept, linked (developer's
point). The developer also asked for separate data for each pedal. Record
contents, difference table and the accepted proposals: `DESIGN.md`.

**Known hazard, from the same report:** never send `12 25` (SnapTone
read) to a GP-50. The handler is empty, and the report expects edits to
stop reaching the sound processor until a power cycle.

## 2026-12-21: Status (superseded 2026-12-22)

- **Done:** scope reduced (entry above); `DESIGN.md`, `CLAUDE.md` and the
  open questions updated to match. No code yet; nothing sent to a pedal.
- **Next:** Stage 2 reading, no pedal needed: IR and SnapTone upload, name
  reads, NAM and WAV conversion, and pedal identity, from the sibling
  journal's Q21, the firmware report, VLTN, gp200-studio, NamtoClo and
  drewmerc302. List each protocol with its source and confidence, then
  draft the upload write rules (Q2) for the developer.
- **Optional, developer:** the VLTN discussion post (#154) describes the
  bigger idea; a short follow-up there would bring it up to date.

## 2026-12-22: Where converters come from; save only the originals

**Question** (developer): is NAM-to-SnapTone conversion a documented
public process, or reverse engineered?

**Found** (read on GitHub and the web; nothing run): the NAM format is
public; no official SnapTone documentation was found.
- **VLTN** (`app/src/renderer/src/snaptone/htkpa.ts`): describes itself as
  a faithful port of Valeton Suite 2.1.0's algorithm, worked out by
  disassembly, with constant tables copied verbatim from Valeton's file.
  Asks the user to supply Valeton's test signal, `nam_input_wav.wav`.
- **NamtoClo** (Goaltoday, and daverage's fork): rebuilt from Valeton's
  GP-200 software; comments cite addresses in `HTUSBTools.dll`; ships
  `nam_input_wav.wav`. Its technical reference (.docx in the repo)
  describes the method step by step. Its GP-5/50 upload was worked out
  from USB captures.
- **gp200-studio** (`src/core/snaptone/fit.ts`): says "our own method,
  written from scratch", with its own test signal and measurements on a
  real GP-200. Container knowledge partly from VLTN. GP-200 only.
- **IR conversion** (from VLTN's description of Suite): first channel,
  resample to 44.1 kHz, 24-bit, keep the first 512 samples (GP-5 family)
  or 1,024 (GP-200 family).
- **SnapTone sizes:** same structure on both pedals, but the long filter
  is 512 taps on the GP-50 and 1,024 on the GP-200.

**Claude's earlier advice corrected:** "reuse any GPL or MIT converter"
was too simple; what each converter is based on matters too.

**Law** (developer's own research; not legal advice): in Canada, reverse
engineering is generally not a copyright violation; copying code or images
is. "I am not doing that." Claude added, from memory and not checked: the
Copyright Act has an interoperability exception (s. 30.61). Valeton's
licence terms weren't found, and a contract is a separate question.
Whether any editor uses Valeton's images wasn't checked.

**SnapTone download sites** (developer's question): no real ones. NAM is
what people share. Near misses: a free Andertons zip of "SnapTones" (file
type not stated), and Tonecatch, a commercial library with `.clo`
downloads in its $19 tier (GP-5/50/150/180).

**Valeton's leftover file:** on the developer's PC,
`C:\ProgramData\HTCache\namClo.clo` (2026-09-29, 8,840 bytes, starts
`VTSI`, long filter 1,024 taps, so GP-200 size). Overwritten at each
conversion. Not checked: whether it is exactly what is sent, or whether
one is left for the GP-50. Not needed under the decision below.

**Decision** (developer): don't save the converted files; it is like
keeping compiled object files in a code repo. Valeton's manual talks only
of loading NAM files, so the conversion stays hidden from users. This
replaces the 2026-12-21 decision to keep both. The accepted addition:
note the converting software and its version, since a different version
may convert differently.

**Consequence:** without saved SnapTones, our tool can upload a NAM only
with its own converter. Hence the build order in `DESIGN.md`: tracking,
then IR upload, then NAM upload.

**Prior work missed by the survey:** gp200-tone-desk (`SURVEY.md`).

**Storage layout** (developer, same day): NAM and IR files aren't tied to
a pedal and may sit in different places on different pedals, so each is
stored once and linked from separate per-pedal data. Replaces the
2026-12-21 choice of one complete folder per pedal, with files stored
twice (Claude's proposal). Layout: `DESIGN.md`, "Storage layout".

## 2026-12-22: Under discussion: web or desktop, hidden storage

Settled later the same day: see "Web app, with its data in a folder".

**Developer's view:**
- Users shouldn't see or handle the underlying files. That files are used
  is an implementation detail that could change. No need to go to great
  lengths to hide them; somewhere like `AppData\Local` would do.
- A web app's advantages: no install, automatic updates, works on any
  system. A desktop app means ruling out Linux and Mac, or building and
  releasing several versions, which the developer has "no interest in
  doing". **Thinking it over.**
- Keeping links between pedals and files sound (referential integrity) is
  a good thing.

**Claude's suggestions, awaiting an answer:**
- **Web app**, if its data can be made safe. The browser's private storage
  is hidden from users and does the job of `AppData`. Works in Chrome and
  Edge, not Safari. (Claude first leaned to desktop because of `AppData`,
  then agreed the developer's reasons outweigh that.)
- **The weakness is data loss**: clearing the site's data wipes it. Three
  protections: ask the browser for persistent storage (doesn't stop a
  manual clear); Back up and Restore with a single file, in the first
  version; a backup file chosen once and updated by the app after each
  change (Chrome/Edge; may ask for permission again). Try the third in a
  small trial before committing to a web app.
- **Refuse to delete** a NAM or IR that a pedal's record still uses; the
  user changes the pedal's record first. (Replaces "refused, or says which
  pedals use it" in `DESIGN.md`, "Storage layout".)
- **Checks:** every link leads to a file, each time the app opens; every
  file matches its checksum, on backup and restore.
- Only one part of the code knows how the data is stored.

## 2026-12-22: Status (superseded the same day)

- **Done:** plan revised (entry above; `DESIGN.md`). No code yet; nothing
  sent to a pedal.
- **First:** continue "Under discussion" (entry above) with the developer:
  web or desktop, and the suggestions awaiting an answer. Record what is
  decided in `DESIGN.md`. The reading below doesn't depend on it.
- **Next:** Stage 2, tracking. First the reading, no pedal needed: how to
  read IR and SnapTone names on both pedals (Q13, Q14) and whether a pedal
  identifies itself (Q10), from the sibling journal's Q21, the firmware
  report, gp200-studio, VLTN and drewmerc302.
- **Optional, developer:** the VLTN discussion post (#154) describes the
  bigger idea; a short follow-up there would bring it up to date.

## 2026-12-22: Web app, with its data in a folder

**The worry** (developer): a seemingly unrelated action on a different
website could delete our data.

**What Claude knows about browsers** (general knowledge; nothing tested or
looked up):
- Another website can't delete our data. Clearing browsing data can: the
  "cookies and other site data" option covers every site at once. So can
  clearing another project on the same GitHub Pages account (one shared
  site), or the browser itself when disk space is low. Asking for
  persistent storage prevents only the last.
- A web app can keep its data in a real folder the user chooses
  (Chrome/Edge). Clearing browser data then loses only the memory of which
  folder it was.
- Chrome blocks `AppData` and the home folder itself, but not an ordinary
  folder inside home. The folder window can be opened at Documents, but
  not at home.

**Options weighed:** private storage alone (unsafe); private storage plus
an automatic backup file (two copies to keep in step); a real folder as
the only copy (chosen); a helper program (an install and a build per
system, so no better than desktop).

**Hiding the folder:** the developer raised a dot folder in the home
folder, where few users look. A web app can't create one silently: the
user would have to find home and make it. The developer: no point hiding
what people must select to start, and a hidden attribute would look as if
nothing had happened. Documents it is.

**A database or binary format** (developer's question): no. It can be
deleted as easily; damage could take everything at once; browser databases
are built for private storage, so a save would generally rewrite the whole
file; and plain originals stay usable with Valeton's software if our tool
is gone.

**Decided:** five rows in `DESIGN.md`, "Decisions". Proposed by Claude,
not yet answered: a short `README.txt` in the folder saying which app it
belongs to and how to back it up.

**The trial, before building on this** (Q16): a small throwaway page.
Checks: the folder is remembered after a browser restart; how often
permission is asked for; everything comes back after clearing browser
data; whether a Documents folder synced by OneDrive causes trouble. Also,
since backups need a second folder: whether two folders mean two
permission requests, and what the app sees when the backup drive is
unplugged.

**Automatic backups** (developer's question: should the zip be automatic?
Not in the data folder; maybe in home?). Automatic, because a backup that
relies on remembering is usually missing when needed. Not home: normally
the same disk as Documents, so no help if the disk fails; not covered by
OneDrive; and the user would have to find it and make a folder there. A
second folder has to be chosen anyway, so the app suggests a safer place.
Five zips are kept so that a mistake in the newest leaves older good
ones. Space not measured. Decided: `DESIGN.md`, "Backups".

## 2026-12-22: Folder trial: goal, pass criteria, tool

**Goal:** find out whether folders the user chooses can be the web app's
storage and backup place (Q16), before any app code relies on it.

**Passes if**, in Edge with real folders:
1. Both folders can be chosen, one in Documents and one in OneDrive, and
   written to.
2. After a full browser restart both are remembered, and reconnecting
   takes at most one button press and one permission window per folder.
3. Once allowed on every visit, a later restart asks nothing.
4. After clearing browser data, choosing the same folders again brings
   everything back: the data check passes with the original creation time.
5. With the backup drive removed, the app says the backup wasn't made.
6. A data folder in OneDrive takes repeated writes with no failed check.

1, 2 and 4 are needed for the design. If 3 fails it still works, with a
button press at each start. If 5 or 6 fails, we adjust the app or advise
against that location.

**Tool** (throwaway, not in the repo):
`Valeton-Pedal-Editor-testing\2026-12-22_folder-trial\`, `python trial.py`.
Serves a page with 40 made-up files of 300 KB, checksums, one pedal file
and zip backups, and opens it in an Edge profile of its own, so clearing
data touches nothing else. Steps are on the page; events go to
`trial.log`. Chrome isn't installed on the developer's PC, so this covers
Edge only.

**Checked by Claude, in the desktop app's browser with its private file
area standing in for real folders:** writing, checking, change, automatic
and manual backup, five kept, other files left alone, backup folder inside
the data folder refused. One flipped bit and one deleted file were both
reported by name, and no automatic backup followed; a missing backup
folder was reported with the last good date. The zip opens in Python and
Windows. **Not covered by that:** folder windows, permissions, restarts,
clearing data, OneDrive, a removed drive. Those are the trial.

**First run** (developer, 2026-12-22, Edge 160; from `trial.log` and the
folders themselves). Partial: the log shows one page opening and no
restart, so criteria 2-4 are untested.
- **1, choosing and writing: works, but not as planned.** Both folders
  ended up in OneDrive (`OneDrive\Documents\Test1` and `Test1_backups`).
  Edge asked permission for each. 40 files (11 MB) took 4.2 s to write;
  backups took 0.7-0.8 s.
- **2 restart, 3 every visit, 4 clearing data:** not tested.
- **5, missing drive:** not tested. No backup folder other than
  `Test1_backups` was chosen, and both "Back up now" presses worked.
- **6, data folder in OneDrive: passed.** 7 changes and every check
  passed. Checked separately on disk: 40 of 40 files match, and all three
  zips are sound with 40 of 40 matching files.
- **Finding: two Documents folders.** The developer took the data folder
  to be in home's Documents; it is in OneDrive's. Windows' own Documents
  setting still points to home. The browser tells an app only the
  folder's name, not its path, so our app can't show which one it is.
- **Unexplained:** four folder choices ended as "aborted" (17:49-17:57),
  the last around when an empty `OneDrive\Valeton Trial Data` was made.
  Edge reports a cancelled window and a refused permission in much the
  same way. Not followed up; the trial starts fresh.

**Second run prepared** (developer's choice, 2026-12-22: start fresh). The
first run's steps were too dense and a skipped step didn't show. Now the
launcher makes both folders (`Documents\Valeton trial` in home,
`OneDrive\Valeton trial backups`), the page gives their paths to paste,
and each step is ticked only when it has been seen to happen; a restart
counts only if Edge had fully closed. Same command; new Edge profile, and
new files: `trial-2.log`, `progress-2.json`. Criterion 6 passed in the
first run and isn't repeated. The ticking was checked with the private
file area standing in for folders: a plain reload doesn't count as a
restart.

**Second run** (developer, 2026-12-23, Edge 160; from `trial-2.log` and
the files themselves). Everything the design needs passed.
- **1, choosing and writing: passed**, data in home's Documents, backups
  in OneDrive. 40 files (11 MB) took 4.3 s to write; the backup 0.7 s.
- **2, restart: passed.** Both folders remembered. One press of Reconnect
  and one permission window covered both folders.
- **3, every visit: passed.** The next restart asked nothing.
- **4, clearing browser data: passed.** Both folders were forgotten;
  choosing them again brought everything back, same creation time, 40 of
  40 files matching. No needless backup followed.
- **5, missing drive:** skipped (developer, 2026-12-23). To be tested when
  the real backup feature is built.
- **On disk, checked separately:** 40 of 40 files match, in the folder and
  in the zip.
- **Finding:** at step 4 the developer didn't know where the folders were
  (Q17). The page had hidden the paths by then.

**Purge** (developer's OK, 2026-12-23): `Documents\Valeton trial` and
`OneDrive\Valeton trial backups`, and `2026-12-22_folder-trial` in the
testing folder (page, logs, Edge profiles), sent to the Recycle Bin. The
developer had removed the first run's folders.

## 2026-12-23: Status (superseded the same day)

- **Done:** web app, folder storage, automatic backups and how folders are
  found again decided (`DESIGN.md`); folder trial passed in Edge and its
  files purged. No code yet; nothing sent to a pedal.
- **Next:** Stage 2 reading, no pedal needed: how to read IR and SnapTone
  names on both pedals (Q13, Q14) and whether a pedal identifies itself
  (Q10), from the sibling journal's Q21, the firmware report,
  gp200-studio, VLTN and drewmerc302.
- **Later:** test a missing backup drive when backups are built.
- **Decided 2026-12-23 (developer):** GitHub Pages, installable as a PWA,
  and a `README.txt` in the data folder (`DESIGN.md`).
- **Repo renamed** from `Valeton-Pedal-Editor` to
  `GP-200-GP-50-IR-NAM-Manager`, before hosting because a GitHub Pages
  address changes with the repo name and doesn't redirect. Folders on the
  PC keep the old name (developer, 2026-12-23).
- **Private repo, app run locally, during development** (developer,
  2026-12-23).
- **To decide with the developer:** other sites (Q15); the name shown in the
  app (Q12).
- **VLTN discussion post (#154):** no follow-up; the developer will say if
  a reply comes. Don't bring it up (developer, 2026-12-23).

## 2026-12-23: Stage 2 reading: names and pedal identity

Read: VLTN Tone Studio (`c18bf5c`), gp200-studio (`9c2b40c`),
drewmerc302/valeton-gp50 (`47b2b58`), phash/gp200editor's handshake notes
and issue #93, the GP-50 firmware report, the sibling journal's Q21. Facts
only, no code copied. Nothing sent to a pedal.

**GP-50, reading names.** Two requests give everything:
- `12 20`: 20 flags, then 20 names of 16 bytes (User IR 1-20).
- `12 24`: 80 flags, then 80 names of 16 bytes (SnapTones; 0-49 factory,
  50-79 the user's).
- Flag 0 = loaded by the user, 1 = factory or empty; empty ones are named
  "Empty" or "User IR n". VLTN marks this as verified on hardware; the
  sources agree on the layout.
- **Never send `12 25`** (the unfinished SnapTone read-back): the firmware
  report expects it to stop edits until a power cycle.

**GP-200, reading names.** One request per place, 30 in all: record
`0x1009` for User IR 1-20, `0x1012` for SnapTones (10: 0-4 play in AMP,
5-9 in DST).
- Reply: place, flag, a 4-byte field, 16-byte name. Flag 0 = loaded, 1 =
  empty. Evidence: a user's GP-200 (1.8.2) compared with Valeton's editor
  (VLTN PR #51), and a capture on 1.8.0. VLTN had it backwards until then.
- Empty IRs read "User IR"; empty SnapTones read a blank name.
- A GP-200LT on 1.6.0 never answered the IR name read (VLTN changelog), so
  no answer must mean "unknown", never "empty".

**The checksum field (Q4).** An upload carries a sum of its contents, and
VLTN and gp200-studio both label the same position in the name reply `sum`.
Returned by the pedal, it would show different contents under the same
name. But the one real reply found (phash's capture, 1.8.0, User IR 1
loaded as "YA HWAT 412 FN5"), decoded here, has 0 there. One place on one
pedal: likely unused, not proven. Neither project uses the value.

**File name to pedal name (Q14).** From VLTN's reading of Valeton Suite
2.1.0 (the version on the developer's PC) and issue #93's captures of the
GP-200 editor:

| Pedal | NAM | IR |
|---|---|---|
| GP-50 | letters and digits only, first 10 | spaces and most punctuation kept, first 10 |
| GP-200 | spaces and `_` kept, first 16 (`Fender DRRI _ Cl`) | same (`DELUXE REVERB OX`) |

The GP-200's name read may show 15: a comment in VLTN says 15 plus an end
mark, #93 says all 16 are usable. The editor on the PC is 1.8.1.

**What that does to matching:** the developer's four files `PNPTFR EVH
5150 EDGE OF BRKUP / HIGH GAIN / LOWGAIN / MIDGAIN FOR VALETON.nam` would
all be `PNPTFREVH5` on the GP-50 and `PNPTFR EVH 5150` on the GP-200 (by the
rules above, not tried). Names alone can't tell them apart.

**Pedal identity (Q10).** The GP-200's hello gives a device type (2 =
GP-200, 3 = LT, 4 = JR); the GP-50 is known by its port name. No project
reads a serial number. Windows on this PC has USB serials `20220118` for
the GP-200 and `20250226` for the GP-50: dates, so probably the same on
every unit of a model (inferred; no second unit to compare). Web MIDI
doesn't expose them.

**Proposed by Claude, not decided:**
1. The app recognises the model; with two pedals of one model on record,
   the user picks which is connected.
2. **Record a load by comparing before and after:** the app reads the names
   before and after the user loads files, shows which places changed, and
   the user only says which file went in each. No typing of places or
   names, and the real name is recorded instead of a predicted one.
3. **Warn when two files would get the same pedal name**, and suggest a
   different name before loading.

## 2026-12-23: Status (superseded the same day)

- **Done:** GitHub Pages, installable as a PWA, `README.txt` in the data
  folder decided (`DESIGN.md`); repo renamed from `Valeton-Pedal-Editor` to
  `GP-200-GP-50-IR-NAM-Manager`; the PC folders renamed to match
  (developer, to avoid confusion later). The testing folder is done; the
  developer renames the repo folder once no session is using it. Entries
  before this one use the old names;
  Stage 2 reading finished (entry above). No app code yet; nothing sent to
  a pedal.
- **During development** the repo stays private and the app runs locally
  (developer).
- **To decide with the developer:** the three proposals in the entry above;
  other sites (Q15); the name shown in the app (Q12).
- **Next:** a small read-only check page, run on both pedals (Q18), with
  its goal and pass criteria set first.
- **Later:** test a missing backup drive when backups are built.
- **VLTN discussion post (#154):** no follow-up; the developer will say if
  a reply comes. Don't bring it up (developer, 2026-12-23).

## 2026-12-23: Name check (Q18): goal and pass criteria

Set before the page was built and before any pedal was read.

**Goal:** find out whether the developer's own GP-50 (1.1.0) and GP-200
(1.8.0) report their IR and SnapTone names the way the published code
says, since all of tracking rests on it.

**Tool:** `check.html`, a page that only reads. It sends a fixed list of
messages and refuses anything else.

**Part 1, pedals as they are.** Passes on each pedal if:
1. every place answers and passes its checks: 100 on the GP-50 (20 IRs, 80
   SnapTones), 30 on the GP-200 (20 IRs, 10 SnapTones);
2. a second read straight after gives the same answer;
3. filled or empty, and the name, match what Valeton's software shows, for
   every User IR and user SnapTone place (the developer compares);
4. the pedal still plays and switches patches normally afterwards.

**Part 2, after loading files with Valeton's software** (one IR and one NAM
on each pedal, names over 16 characters with a space and punctuation).
Passes if:
5. the page reports exactly the places that were loaded as changed;
6. the names it reads are what the pedal and Valeton's software show.

**Recorded, not pass or fail:** how the file name became the pedal's name
(Q14); the GP-200's checksum field, zero or not, for a loaded file (Q4);
re-reads needed; time taken.

**If it fails:** no answer means "unknown", never "empty". The page stops
at the first place that doesn't answer in 3 tries. Then compare the log
with the published formats before trying anything else.

**Built, tried with fake pedals only.** `check.html` (`check.html?fake`
uses fake pedals), code in `src/`, tests run by `npm test`.
- **Read only:** 3 messages can go to the GP-50 and 32 to the GP-200;
  anything else is refused at the one place that sends.
- **Checked against the published bytes:** the GP-200's IR, SnapTone and
  identity requests and its connect message equal VLTN's test vectors. The
  one real captured reply (1.8.0) decodes, and the fake GP-200 produces it
  byte for byte. The GP-50 fake's replies come to 18 and 72 messages, the
  counts valeton-gp50's code expects (0x12 and 0x48).
- **Tests:** 25 pass. Five deliberate breaks (send gate open, gate
  skipped, flag backwards, late reply accepted, checksum not compared)
  each made at least one fail.
- **Doesn't prove** anything about our pedals: that is Q18.
- Framing, log and connect messages come from the Patch Manager. The page
  is plain JavaScript modules like that project; whether the app will be is
  still undecided (`DESIGN.md`).
- Port 8010, because the Patch Manager uses 8000-8002 and browser storage
  is kept per address and port.
- The comparison with the last read is lost when the page is reloaded, so
  part 2 must be done without reloading.

## 2026-12-23: Status (superseded after the name check)

- **Done:** the name check page, tried with fake pedals only (entry above).
  The PC folder rename is finished. Nothing sent to a pedal yet.
- **Next, needs the developer and both pedals:** part 1 of the name check,
  then part 2 (criteria above). Session folder:
  `GP-200-GP-50-IR-NAM-Manager-testing\2026-12-23_name-check`.
- **During development** the repo stays private and the app runs locally
  (developer).
- **To decide with the developer, before the tracking screens:** the three
  proposals in "Stage 2 reading"; the app's language and build; other sites
  (Q15); the name shown in the app (Q12).
- **Later:** test a missing backup drive when backups are built.
- **VLTN discussion post (#154):** no follow-up; the developer will say if
  a reply comes. Don't bring it up (developer, 2026-12-23).

## 2026-12-23: Name check results

Run by the developer in Edge 160, on the GP-50 (1.1.0, read from the pedal)
and the GP-200 (1.8.0, not read). Two reads of each pedal with nothing
loaded, then an IR `T-1 Lead_Cab M1965.wav` and a NAM `T-1 Lead_Amp
M1965.nam` loaded on each with Valeton's software, then one more read of
each. The page wasn't reloaded in between.

| # | Criterion | Result |
|---|---|---|
| 1 | Every place answers | Pass: 100 and 30 places, in all 6 reads, no re-reads |
| 2 | Second read the same | Pass: 0 changes on both |
| 3 | Matches Valeton's software | Pass for empty and names (nothing was loaded; Valeton Suite also says "Empty 3"). The page wrongly called the GP-50's 30 empty SnapTones "not as expected"; fixed |
| 4 | Pedals play normally afterwards | GP-50: pass. GP-200: pass on a retest; the patch in use was silent once, not reproduced in three more reads (Q19) |
| 5 | Exactly the loaded places change | Pass: 2 of 100 and 2 of 30 |
| 6 | Names are what the pedal and software show | Developer: "saw what was expected"; exact names in Valeton's software not noted |

**Where they landed:** GP-50 User IR 3 and SnapTone 53 (Valeton Suite's
"Empty 3"); GP-200 User IR 1 and SnapTone 3. The GP-200's software doesn't
number the IR places (developer), so the user can't easily say where a file
went: a reason for proposal 2, comparing before and after.

**Names read:**

| Pedal | IR | NAM |
|---|---|---|
| GP-50 | `T-1 Lead_C` (first 10, all kept) | `T1 LeadAmp` (`-` and `_` dropped, **space kept**, then first 10) |
| GP-200 | `T-1 Lead_Cab M1` (first **15**) | `T-1 Lead_Amp M1` (first **15**) |

The NAM's name comes from the file name, not from the name stored inside it
(`HK40D Lead DCO M1965`).

**Corrections to the reading notes:** the GP-50's empty SnapTones are
"Empty 1" to "Empty 30", not "Empty"; its NAM names keep spaces, so the four
EVH files would be `PNPTFR EVH` there, still all the same; the GP-200 reads
back 15 characters, whatever is sent.

**Checksum field:** 0 for every GP-200 place, loaded or empty. Different
contents under the same name can't be detected.

**Also seen:** empty GP-200 IRs carry four leftover bytes after the name's
end, the same in all 59 replies; reading stops at the end mark, so they
don't show. Times: 0.3 s for the GP-50, 2.1 s for the GP-200 (mostly our own
pauses and one request per place).

**Kept:** the last read of each pedal is `tests/fixtures/real-replies.json`;
the fakes now give the same bytes (`tests/real-replies.test.js`).

**Doesn't prove:** other firmware versions, other characters in names, or
what happens after a rename or delete.

## 2026-12-23: Status (superseded the same day)

- **Done:** the name check (entry above). Tracking can rest on names and
  loaded/empty flags. The GP-200's one silent
  patch wasn't reproduced (Q19).
- **Decided 2026-12-23 (developer):** file name and name on the pedal are
  separate data; a rename made in Valeton's software shows as a mismatch
  (`DESIGN.md`).
- **Proposed by Claude, explained to the developer, no answer yet; build on
  them and put them in the review file:**
  1. Two pedals of one model: use the record that matches best, show the
     user's name for that pedal, let them change it (from the developer's
     idea that the comparison covers it).
  2. While files are loaded with Valeton's software: read before and after,
     show what changed, the user says which file it was.
  3. Warn when two files would get the same name on the pedal.
  4. Plain JavaScript modules, no build step, like the Patch Manager.
- **Idea from the developer (2026-12-23), to build in:** show what a place
  held before as well as what it holds now, as the name check page did.
  Claude's suggestion for how, for the review file: keep every earlier entry
  for a place in the pedal's file (file, name on the pedal, dates), not only
  the last one, so "what was in User IR 3 before?" can be answered and put
  back. The screen shows the last one; the rest on request. To settle: may a
  library file be deleted when only a past entry uses it? Suggested: yes,
  after saying so; the entry keeps the name and checksum.
- **Still open:** other sites (Q15); the name shown in the app (Q12).
- **Next:** the tracking app for the GP-50 (Stage 2).
- **Both pedals still hold the test files** (places above): handy for the
  next hardware test. They are renamed copies: the IR of `Marshall 1960 Lead
  4x12, Celestion G12M 1973, Beyerdynamic M201.wav`, the NAM of `HK40D Lead
  DCO M1965.nam`, both in `Documents\GP-200`.
- **To purge, agreed by the developer 2026-12-23:**
  `GP-200-GP-50-IR-NAM-Manager-testing\2026-12-23_name-check`. The first try
  failed because the folder was in use (probably the terminal running the
  page's server). Send it to the Recycle Bin, then note it here.
- **During development** the repo stays private and the app runs locally
  (developer).
- **Later:** test a missing backup drive when backups are built.
- **VLTN discussion post (#154):** no follow-up; the developer will say if
  a reply comes. Don't bring it up (developer, 2026-12-23).

## 2026-12-23: Uploads tested first; write rules for this run

**Plan changed** (developer): "validating the ability to upload NAM and IRs
should be done soon - if that is in question, nothing else matters."
Uploads are tested before the app is built, and the app then does upload
and tracking together (`DESIGN.md`, "Stage plan"). Claude had first
proposed trying other people's apps before writing our own; dropped,
because their code gives the exact messages and our own code is what has to
work.

**Go-ahead** (developer, before going out for a few hours): proceed with
write tests; nothing on either pedal is precious and a factory reset is
fine; both pedals stay on and connected; uploading the same files to a
different place could be interesting; if feasibility passes, go on to the
app.

**Write rules used for this run.** Drafted by Claude, not yet reviewed by
the developer (Q2):
- W1. Only two kinds of write exist in the code: upload an IR, upload a
  SnapTone. No delete, no rename, never firmware, never GP-50 `12 25`.
- W2. Only user places: IR 1-20 on both; SnapTone 51-80 on the GP-50 (1-50
  are factory), 1-10 on the GP-200. The one function that sends checks
  every message.
- W3. All names are read before and after. Only the chosen place may differ.
- W4. Tests use empty places, so the two files on each pedal stay as they
  are for comparison.
- W5. GP-50: one frame, then wait for its acknowledgement; a refused or
  unanswered frame is sent again, up to 3 tries. GP-200: paced frames,
  then wait for its "stored" reply; never repeated automatically.
- W6. Anything unexpected stops the run and is reported.
- W7. In the app, an upload happens only after the user confirms it, seeing
  the file, the place, and what is there now.

**Pass criteria, per pedal, for one IR and one NAM:**
1. the pedal accepts every frame (GP-50) or replies "stored" (GP-200);
2. the names read afterwards show the chosen place loaded with the expected
   name, and no other place changed;
3. a second read, on a new connection, gives the same;
4. patches read the same before and after;
5. *developer:* still there after a power cycle;
6. *developer:* sounds like the same file loaded by Valeton's software.

1-4 decide whether to build the app; 5 and 6 need hands and ears.

## 2026-12-23: Upload test results

Run by Claude with both pedals on USB, from node through a small Python MIDI
bridge (scratch, not kept), using the app's own code in `src/core`. The
browser was not involved. Logs:
`GP-200-GP-50-IR-NAM-Manager-testing\2026-12-23_upload-test`.

**Before sending:** the messages for all four uploads (IR and SnapTone, both
pedals) equal VLTN Tone Studio's own encoder byte for byte. The GP-50
firmware report describes the same GP-50 layout independently.

**Loaded, all into empty places** (the IR and NAM of the name check):

| Place | GP-50 | GP-200 | Contents |
|---|---|---|---|
| User IR 5, `Own Cab` | 0.1 s | 0.6 s | our conversion of the WAV |
| SnapTone 55 / 4, `Own Amp` | 0.2 s | 1.3 s | our conversion of the NAM |
| SnapTone 56 / 5, `Val Amp` | 0.2 s | 1.3 s | Valeton's own conversion, sent by us |

`Val Amp` is a control: if it sounds like the one Valeton's software loaded
(SnapTone 53 / 3) and `Own Amp` doesn't, sending is right and the converter
is the difference. Its data came from Valeton's leftover file, `HTCache\
namClo.clo`, written when the developer loaded that NAM today.

| # | Criterion | Result |
|---|---|---|
| 1 | Accepted | Pass, 6 of 6: every GP-50 frame acknowledged first time; the GP-200 replied "stored" (1) |
| 2 | Right place and name, nothing else changed | Pass, 6 of 6 (100 and 30 places compared each time) |
| 3 | Same on a new connection | Pass on both |
| 4 | Patches the same | Pass: 100 and 256 patches, checksums equal. Two reads before any upload were equal too, so the check is steady |
| 5 | Survives a power cycle | *Developer* |
| 6 | Sounds the same as Valeton's | *Developer* |

**Settles Q3** (the published protocols work on 1.1.0 and 1.8.0) as far as
the pedals can report. It does not prove the sound: a pedal reports only a
name.

**The NAM converter** is gp200-studio's (`src/vendor/NOTICE.md`). The
2026-12-22 decision ruled out VLTN's and NamtoClo's, which follow
Valeton's own method; this one is its author's own. Its fitting option for
the long filter's length gives the GP-50's 512 values directly. That the
GP-50 treats the data like the GP-200 does is an assumption.
- 42-44 s per NAM on this PC.
- In its own model of the pedal, error against the NAM at -30/-15/-3 dB
  input: GP-200 -15/-12/-7 dB, GP-50 -11/-8/-5 dB. "Close" at low level,
  "noticeably different" when driven hard.
- Valeton's conversion scores about 0 dB there. That measure compares
  waveforms, so a small delay or flipped polarity would also give 0 dB; it
  doesn't show that ours sounds better. Valeton's is also 2.5-8 dB quieter
  than the NAM in that model, so ours may play louder.

**The GP-200's DST places** (SnapTone 6-10) weren't tried.

## 2026-12-23: First app version

Built the same day, on Claude's calls (list in `REVIEW.md`). Pages for each
pedal, files and backups; design in `DESIGN.md`.

**Checked:**
- Real pedals, from node, through the app's own load sequence
  (`src/core/loader.js`): an IR and a NAM on each, recorded and matching
  afterwards. GP-50 User IR 6 and SnapTone 57; GP-200 User IR 6 and SnapTone
  6 (DST, so that bank works too). All 356 patches still unchanged.
- The page, in the desktop app's browser with fake pedals and the browser's
  private storage: first start, loading an IR and a real NAM (in a worker),
  a pedal changed behind the app's back (stopped), a reset pedal ("Load 1
  again"), sorting out, history, files, backup.

**Not checked:** Edge talking to a pedal for uploads (the desktop app's
browser refuses MIDI, and it wasn't worked around); real folders and their
permission windows. Restore through the page worked with private storage.

**Found while testing:** the wait for the GP-200's "stored" reply started
before sending, not after. A hidden tab's slowed timers could have made a
good upload look failed. Fixed in the code.

**Suite speed:** Windows rounds each short timer up to about 15 ms; the
fakes used hundreds. Zero-length waits are now skipped.

## 2026-12-23: Status (superseded 2026-12-24)

- **Done:** uploads work on both pedals; first app version (entries above).
- **Next, the developer:** the tests and choices in `REVIEW.md`. The first
  question is Q20, how it sounds: it decides whether NAM upload stays.
- **Then:** fixes from the review; installable and hosted (needs the repo
  public, with the developer's OK).
- **On the pedals:** the developer's own test files plus 5 of ours on each
  (table in `REVIEW.md`).
- **Purged 2026-12-23** (developer's OK): the `2026-12-23_name-check` testing
  folder, to the Recycle Bin. `2026-12-23_upload-test` (logs) stays until the
  review is done.
- **Still open:** other sites (Q15; the app contacts none); names (Q12).
- **Later:** a missing backup drive, for real.
- **VLTN discussion post (#154):** don't bring it up (developer, 2026-12-23).

**Proposed additions to the standards skill** (Claude, 2026-12-23; also for
the list near the top):
- Look before creating a file: `.claude/launch.json` was overwritten unseen
  (restored from git), as `.gitignore` had been earlier the same week.
- Test a wait's clock from the moment it matters: a reply timer that began
  before a long send passed on fast hardware and failed in slow tests.

## 2026-12-24: Developer's review tests (`REVIEW.md`), results as they come

**Test 1, power cycle** (criterion 5 of the upload test). The developer
switched both pedals off and on, then looked in Valeton's desktop software.
- **GP-200, seen in two screenshots:** SnapTone 3 `T-1 Lead_Amp M1`, 4 `Own
  Amp`, 5 `Val Amp`; User IR 1 `T-1 Lead_Cab M1`, 5 `Own Cab`, 6 `App Cab`.
  All as loaded; the other places visible are empty.
- **GP-200 SnapTone 6 `App Amp`:** also there, first of the SnapTones in the
  DST module's list (developer). So all seven GP-200 files survived: pass.
  Valeton's DST list then goes on "SnapTone 2" to "SnapTone 5" (screenshot),
  so its numbers start at 1 again there.
- **Changed to match:** our app now shows those five places as DST SnapTone
  1-5, not SnapTone 6-10. Labels only: records and messages keep 6-10. Notes
  and logs before today use the old numbers. Suite 54 pass; seen on the page
  with fake pedals.
- **GP-50, seen in two screenshots of Valeton Suite:** User IR 3 `T-1
  Lead_C`, 5 `Own Cab`, 6 `App Cab`; SnapTone 53 `T1 LeadAmp`, 55 `Own Amp`,
  56 `Val Amp`, 57 `App Amp`. All seven as loaded; the user places around
  them are empty.
- **Test 1: pass on both pedals, 14 of 14 files.** Criterion 5 of the upload
  test is met.
- Valeton Suite gives the SnapTones no numbers, but calls our 54 "Empty 4"
  and our 58 "Empty 8". On the pedal the developer finds them by name; our
  numbers 51-80 stay.

**GP-50: a SnapTone and a user IR can't play together.** Turning on NS
disables AMP and CAB (developer; GP-50 manual, page 15). Claude's listening
instructions had used both at once there; corrected in `REVIEW.md`. So a NAM
of an amp alone has no cab on the GP-50, and most of the pedal's factory amp
SnapTones are described as made with a cabinet. On the GP-200 a SnapTone
plays in AMP or DST, leaving CAB free.
- Also shows that Valeton's software lists our uploads like its own, by the
  same names our tool reads. It doesn't prove the sound (Q20).

**Test 2, listening, GP-200** (criterion 6; Q20). The developer copied the
empty patch in 1-A to 64-A to 64-D, with only the volume pedal, AMP and CAB
on, and one file different from 64-A in each of the others.

| Slot | AMP | CAB | Developer |
|---|---|---|---|
| 64-A | T-1 Lead_Amp M1 | T-1 Lead_Cab M1 | the reference, by Valeton's software |
| 64-B | T-1 Lead_Amp M1 | Own Cab | "almost the same" |
| 64-C | Val Amp | T-1 Lead_Cab M1 | "almost the same" |
| 64-D | Own Amp | T-1 Lead_Cab M1 | louder; close with its volume at about 30 |

- **IR upload and sending a SnapTone:** no clear difference heard. By ear, on
  one pedal, with one IR and one NAM.
- **Our conversion is louder**, as predicted (Valeton's was 2.5-8 dB quieter
  in our model of the pedal).
- **No finer comparison needed** (developer): the same sound and level as
  Valeton's software from the same NAM "is all that matters. And even then,
  it does not matter that much", because anyone who loads an amp starts by
  adjusting its settings. Claude takes this as: NAM loading stays, with
  our converter.
- **GP-50, NAM** (empty patch, only NS on): `T1 LeadAmp` and `Own Amp` "sound
  the same", with maybe a very slight volume difference. So the converter's
  assumption, that the GP-50 handles the data like the GP-200, holds by ear.
- **Not explained:** ours is clearly louder on the GP-200 but not on the
  GP-50. Our model of the pedal predicts a gap on both. The level table below
  uses a leftover file from the GP-200 or GP-50 load, not known which. Not
  chased: it changes nothing the user can't adjust.
- **GP-50, IR:** not reported. To hear during the Edge test.

**Can our level match Valeton's?** Measured again in our model of the pedal,
one NAM (`HK40D Lead DCO M1965.nam`, loudness -26.2 in its own metadata),
Valeton's data from `C:\ProgramData\HTCache\namClo.clo`:

| Input level | Valeton's, against the NAM | Ours, against the NAM |
|---|---|---|
| -30 dB | -8.1 dB | 0.0 dB |
| -15 dB | -4.4 dB | +0.4 dB |
| -3 dB | -3.5 dB | +0.5 dB |

- The gap changes with how hard the NAM is driven, so no single volume change
  matches it everywhere; about 4 dB would fit normal playing.
- One NAM can't tell a fixed cut from Valeton setting every NAM to the same
  loudness. A cut based on it could make other NAMs worse.
- **Left as it is** (Claude, from the developer's view above). To settle it
  if it ever matters: load two or three quite different NAMs with Valeton's
  software and measure `namClo.clo` after each; it's overwritten every time.

**Test 3, Edge: first screens** (developer, real pedals, before any load).
Works: choosing a folder, starting new, and reading both pedals in Edge. The
pedals connected without a question, because Edge had already been allowed
MIDI for this address in the name check. What was confusing, and the change:

| Seen | Changed to |
|---|---|
| A folder with other files was refused at the bottom of the screen, unseen; the button "looked like it had done nothing" | A window says so and offers "Choose another folder…". All messages are now at the top, and stay there when scrolling |
| "Start new" and "Restore a backup" looked like text boxes | Buttons have a grey fill everywhere; Start new is the main one, each with a line on what it does |
| "7 places need attention" for files loaded by other software; "not sure what I am supposed to do" | A panel says the pedal has files this app didn't load, what to do about them, and how to load one. Those rows say "Not identified", with an "Identify…" button; only real mismatches are pointed out in orange |

- **New:** "Record all names", and a name-only place can be identified later
  (it couldn't be before). Identifying it doesn't add to its history.
- "Upload from mobile" in the folder window is Edge's own button, not ours.
- **Checked** with fake pedals: refused folder, start new, record names,
  identify, a load, a mismatch, a silent pedal; light and dark. Suite 55 pass.
  Not yet seen by the developer on the real pedals.

**Second round on the same screens** (developer, the same day). The changes in
the table above were still unclear, mostly because they showed the app's own
bookkeeping. Replaced:

| Developer | Changed to |
|---|---|
| The Patch Manager's explicit connection "feels more natural"; ours read both pedals by itself | A Home page with a Connect / Disconnect button for each pedal. The browser isn't asked for MIDI before the first one is pressed. The drawings are the developer's own from the Patch Manager |
| "Not identified", "Identify" and "record names" aren't intuitive | Gone. Such a file says "Not loaded by this app", with "Add its file…" for someone who has the original |
| "Read again": "why would I ever use that?" | "Check for changes" (after using Valeton's software) |
| "Files": "no idea what that is for" | "Saved files", with a line saying what they are |
| Backup had an unexplained orange dot | No dots. Home says in words when no backups are being made, or one failed |

- Also: a place that's fine shows no status; "Rename" and a second pedal of the
  same model moved to the foot of the page.
- **Bug found on the way:** the browser remembers one backup folder. After
  changing to another data folder, the app went on backing up to the old
  one's, and would in time have deleted the old folder's backups (five are
  kept). Now it's used only if the data folder's own settings name it. Two
  data folders whose backup folders have the same name would still be mixed up.
- **Checked** with fake pedals in the page: connect, disconnect, not found,
  offline record, changed, missing, keep, other software's file, a load, saved
  files, backups. Suite 55 pass. The page itself has no automated tests.

**Proposed for the standards skill** (Claude): a screen for users shows what
they can do, not the program's own states; one round of rewording didn't fix
what removing the states did.

**Third round: one clear way to do each thing** (developer: "multiple ways to
do the same thing on one screen" is confusing; "Open GP-200" under the drawing
could be read as "connect"). Now a rule in `CLAUDE.md`. Removed:
- "Open" on Home: a connected pedal's page is reached by its button at the top;
- Connect / Disconnect on the pedals' pages: only on Home;
- "Use another folder…" on Backup, and "Backups…" on Home;
- "Add files…" on Saved files: files are added when loading them.

The developer asked whether Home is needed at all. Kept (Claude): it's where
both pedals show side by side, as in the Patch Manager, and the only place to
connect and to change the folder. A pedal has a page at the top only while
connected or when something is on record for it. The two models are built in;
the browser shows no ports until MIDI is allowed, so buttons can't come from
the ports found.

**Choices in a window are ordinary buttons with the explanation beside them**
(developer): the wide blocks holding both still didn't look clickable after
they were coloured in. Changed in the empty-folder and "Sort out…" windows. The
developer reached the first-time screens again in an Edge private window, which
remembers no folder.

**Anything pressable looks pressable** (developer; now a rule in `CLAUDE.md`).
"Add its file…", "Before: …", "Rename…", "Use another folder…" and "Save log"
were coloured text; all are bordered buttons now, smaller where they matter
less. A check of every page's buttons for a missing fill or border finds none.

**Proposed for the standards skill** (`WEB-UI.md`; the developer's principles):
one clear way to do a thing on a screen; anything pressable looks pressable.
Evidence: this session, one first use of the app hit both within minutes.

**Backup page** (developer): "if anything changed", "the last five are kept"
and "use another drive or a synced folder" were each unclear, the last also on
whether it's a must. Rewritten in full sentences; restoring has its own section.
- The developer expected a current copy at all times plus four before it, and
  asked whether six loads in one session use up all five. They don't: a
  session makes one backup, the next time the app opens. But until then its
  loads aren't backed up, and "Back up now" pressed several times in a day does
  push out older ones.
- **Proposed (Claude), waiting for the developer:** update the day's backup
  after every load, and keep one per day for the last five days the app was
  used. It would replace "Backups" 2 and 3 in `DESIGN.md`.

**Help: what to cover** (collected as questions come up; Q21).
- **"i" buttons**, only where a clear label isn't enough: "Not loaded by this
  app", "Check for changes", "Before: …", how backups work.
- **Help page:** quick start; browsers, pedals and firmware; what IRs, NAMs and
  SnapTones are ("N->S" on the GP-50); a SnapTone turns AMP and CAB off on the
  GP-50, not on the GP-200; a name can be checked on the pedal, the contents
  can't; restoring a backup; when something goes wrong; not Valeton's software.
- **Asked by the developer so far:** what "Upload from mobile" is (Edge's own
  button); why no question came up on connecting (MIDI already allowed);
  whether the pedals are built in or found by port; how to see the first
  screens again (a private window); when backups are made and how many are
  kept; a different drive for backups: suggestion or requirement.

**Test 3, loading from Edge to the real pedals: works.** The developer loaded
both pedals from the app; Valeton's desktop programs show every file as loaded
correctly. Not yet listened to.

**Bad files** (developer: "A graceful fail with an useful error message is
great. A crash or corrupted upload is not."). About 40 broken or odd WAVs,
20,000 randomly damaged ones, and about 20 damaged copies each of an A1 NAM and
an A2 one were put through the readers; five nonsense NAMs the reader took were
converted in full.
- **Already right:** conversion and its checks come before anything is sent.
  No WAV crashed it or gave data a pedal can't take.
- **Found and fixed:** (1) a NAM was checked only at Load, after it had been
  saved; now when it's added, and nothing refused is saved. (2) A silent NAM
  and one 64 dB over full level would have been loaded; both refused. (3) A
  sample rate of 1e9 ended in "Array buffer allocation failed", and 7 was
  taken; both refused. (4) A WAV cut short before the part a pedal keeps was
  taken silently; refused. (5) Messages reworded without jargon. (6) A file of
  the wrong kind was refused but saved anyway; no longer.
- **Not refused, on purpose: a poor match.** Of the developer's ten NAMs,
  `Recti_HG711` and `Super Lead` come out "very different" from the original by
  the converter's own measure (error -4 to -2 dB; the other eight -15 to -5).
  A limit there would refuse real files. Whether to say so on screen: Q23.
- A single wild weight (1e30) gives a poor match and is loaded: it can't be
  told from those two, and its level is ordinary.
- **Left as is:** a two-minute song is taken as an IR (its first 12 or 23 ms);
  a float WAV above full level is clipped without a word. Q23.
- Suite 59 pass, including 3,000 randomly damaged WAVs and "nothing is sent for
  a file that can't be converted". Six refusals seen on the page with fake
  pedals; nothing was saved.

**Run on the real pedals while the developer is away: goal and pass criteria**
(set before it). Goal: settle Q14 (which signs a pedal keeps in a name), and
see that a refused file leaves a pedal alone and that the last places work.
1. A cut-short WAV through the app's loader: refused, no message sent, all
   names the same afterwards.
2. All 93 signs the app allows, spread over names of full length, loaded one
   after another into one empty place (User IR 20): each name reads back
   exactly, nothing else changes.
3. A real NAM (`Jcm800.nam`) in the last SnapTone place (GP-50 80, GP-200
   10, which is DST 5): accepted and read back.
Rules W1-W6 apply; anything unexpected stops that pedal's run. Left behind: one
IR and one SnapTone on each pedal, not in the app's record.

**Results of the run** (Claude, 2026-12-24, node with a scratch MIDI bridge and
the app's own `src/core`; Valeton Suite and the GP-200 editor were open but
idle). Logs: `GP-200-GP-50-IR-NAM-Manager-testing\2026-12-24_names-and-bad-files`.

| # | GP-50 | GP-200 |
|---|---|---|
| 1. Cut-short WAV | "This WAV file is cut short."; 0 messages sent; 100 places the same | same message; 0 sent (the 32 counted are the re-read's); 30 the same |
| 2. All 93 signs (and the space) in names | 10 of 10 names exact | 7 of 7 exact |
| 3. `Jcm800.nam` in the last place | SnapTone 80, reads back | DST SnapTone 5, reads back |

- Nothing else changed on either pedal. Before it, both showed the
  developer's loads from Edge: GP-50 User IR 1 `Marshall 1`, SnapTone 51
  `Jcm800`; GP-200 User IR 2 `Marshall 1960 L`, SnapTone 1 `Jcm800`.
- The pedals report names only, so this doesn't show how anything sounds.
- **Messages nobody asked for:** about half a second after each GP-50 load
  came the pedal's list of IR names (19 messages, about 20 ms). Probably Valeton
  Suite asking again after a load; not proven, as it was never closed. It ended
  before our own read, and every load was checked correctly.
- **Left on the pedals:** `Test only` in User IR 20 on both; `Last Place` in
  SnapTone 80 (GP-50) and DST SnapTone 5 (GP-200). The app will show them as
  "Not loaded by this app".

## 2026-12-24: Status (superseded the same day)

- **Done:** power-cycle and listening tests; loading from Edge to both real
  pedals works; the screens reworked after the developer's first use (rules
  added in `CLAUDE.md`); bad files refused clearly. Suite 59 pass.
- **Next, the developer:** listen to today's loads (an IR on the GP-50 needs an
  ordinary amp and the SnapTone off), then tests 4 and 5 in `REVIEW.md`. For
  test 4, our four leftovers above will show up as not loaded by the app.
- **To decide:** Q22 (back up after every load, one per day kept), Q23 (say so
  when a file is usable but doubtful), then the remaining choices in
  `REVIEW.md`, above all the write rules (Q2).
- **Then:** the help (page and "i" buttons), installable, GitHub Pages.
- **To purge after the review, ask first:** testing folders
  `2026-12-23_upload-test` and `2026-12-24_names-and-bad-files`.
- **`CLAUDE.md` is out of date** where it says uploading comes later; fix it
  with the write rules.
- **VLTN discussion post (#154):** don't bring it up (developer, 2026-12-23).

## 2026-12-24: Backups after every change; the help; restore tested

The developer said to build Q22, then the help, and to test backup and restore,
while away.

**Backups after every change** (`src/core/backup.js`; `DESIGN.md`, "Backups").
Claude widened "after every load" to every change to the files or records. A
backup replaces the day's earlier one after it has been written, read back and
noted. Days without changes make none, so "five days" are days with changes.
- **Danger found while designing it:** a folder restored from a backup goes on
  using the same backup folder. Its first backup would have replaced the
  day's backup from the original folder. Now a backup replaces only one that the same data
  folder made (`settings.lastBackup.name`).
- **Also fixed:** a failed backup left an empty zip that counted as one of the
  five; a clock set back could delete the new backup at once; a change made
  during a backup counted as backed up; "Open the backup folder" could open
  another data folder's.
- **Restore:** a damaged zip gave a technical message; a disk that fills up
  left a half-filled folder that couldn't be used again (now emptied); a backup
  from a newer version was written before being refused. A refusal is now in a
  window with "Choose another backup…".

**How it was tested**

| What | Result |
|---|---|
| Suite | 66 pass, 7 of them new. Seven deliberate breaks in `backup.js` each failed a test |
| The page, fake GP-50: two loads and a rename | one zip for the session, renewed each time |
| The same, backup folder deleted, then back | "Loaded … The last backup failed: the backup folder can't be found."; the next load backs up |
| The page, folders in the browser's own storage: damaged and cut-short zips, then a good one | refused with nothing written; then 9 of 10 files the same, the tenth (`settings.json`) differing as it should |
| Node on the real disk, a copy of the developer's `NAM-IR-Test` plus their NAMs and odd names | 7 files 15 ms; 120 files (9 MB) 186 ms; five days kept |
| Windows' own unzip of that backup against our restore | 120 files, none different |

**Doesn't prove:** Edge's real folder window and its permissions after a
restart, an unplugged drive, OneDrive. `REVIEW.md`, test 5.

**The help** (`src/ui/help.js`): a Help page, there before a folder is chosen
too, and "i" buttons beside "Check for changes" and in the File headings. None on
the Backup page, whose text already explains it. A test checks that every
button and page the help names exists under that name; it caught "Save log",
which is in `index.html`. The help says files go nowhere but to the pedal: true
now, to change if Q15 is decided otherwise. Pages now open at their top.

**The skill's rule "prove every check can fail" paid off:** one of the seven
breaks first seemed to fail for the wrong reason (the whole test file). Repeated,
it failed in the right test. The first failure isn't explained.

## 2026-12-24: Help reviewed; Edge's extra button; getting ready to be public

**Developer's review of the help**, and what changed:
- Browsers: "any browser that supports Web MIDI (for example, Edge and Chrome)",
  and the app should say so if it can't run. Now it does when it opens, not at
  Connect. The help adds "and can save files in a folder you choose", because
  Web MIDI isn't enough: Firefox has it but (from memory, not checked) no way to
  choose a folder.
- Reporting a problem, as in the Patch Manager: Save log, then "New issue on
  GitHub", which opens the form with the version, browser, pedals and last error
  filled in (`src/core/report.js`). The app sends nothing. The link works for
  others only once the repo is public.
- The "i" texts close on a click anywhere else, or Esc.

**The log held the files themselves.** Every upload message was logged in full,
so a log posted in an issue would have published the converted IR or NAM, often a
bought one. Now only the start of the first message (place and name) and each
message's length are logged; a test checks it. Logs saved before today still
hold them.

**"Upload from mobile": Edge adds it to every file window** (developer: "I have
seen file dialogs for decades and never seen that"). Checked with a separate Edge 160
and an empty profile, listing the buttons Windows shows in each window:

| Window | "Upload from mobile" |
|---|---|
| Ordinary file choice: any file, `.wav`, `.nam`, and `.prst`/`.zip` as in the Patch Manager | yes, all four |
| Ordinary folder choice | yes |
| The newer file window, `.wav` | yes |
| The folder window our app uses | yes |

- Two more tries of the newer file window opened nothing, so they say nothing.
- Microsoft documents it as an Edge feature ("Mobile upload"), with a policy to
  turn it off, `UploadFromPhoneEnabled`. No page read describes a way for a
  website to. Not tried: turning it off.

**Going public** (developer: "leaning towards making it public now", not
released, to encourage other editor projects to take this in). Claude checked all
57 commits and every file for passwords, keys, and private files: none. Same
name and e-mail address as the public Patch Manager. A README now says what it is, how
to try it, and how another project can use the core; a test runs its example.
**Made public 2026-12-25** (developer: "Edit and go public"), after rewording
remarks about other projects in `SURVEY.md`, `DESIGN.md`, `REVIEW.md` and this
journal, and removing the draft of the VLTN post. The history keeps the old
wording.

## 2026-12-24: Status (superseded 2026-12-25)

- **Done:** backups after every change, the help, and restore tested as far as
  Claude can (entry above). No warnings for doubtful files; a WAV over 10
  seconds is refused (Q23). Suite 71 pass.
- **Next, the developer** (`REVIEW.md`): listen to the loads made from Edge
  (GP-50 User IR 1 with an ordinary amp and the SnapTone off, SnapTone 51;
  GP-200 User IR 2, SnapTone 1), then tests 4 to 6. Four test files of Claude's
  will show as "Not loaded by this app": `Test only` in User IR 20 on both
  pedals, `Last Place` in SnapTone 80 (GP-50) and DST SnapTone 5 (GP-200).
- **To decide:** the choices in `REVIEW.md`, above all the write rules (Q2).
- **The repo is public** since 2026-12-25, not released. What's written here is
  read by others too.
- **Then:** installable, GitHub Pages.
- **To purge after the review, ask first:** testing folders
  `2026-12-23_upload-test`, `2026-12-24_names-and-bad-files` and
  `2026-12-24_backup-restore`.
- **`CLAUDE.md` is out of date** where it says uploading comes later; fix it
  with the write rules.
- **VLTN discussion post (#154):** don't bring it up (developer, 2026-12-23).

## 2026-12-25: Test 4, first try: a check that says nothing

- **What happened:** the developer deleted one IR and one SnapTone from the GP-50
  with Valeton Suite, pressed Check for changes, and saw no notice.
- **Why:** the two deleted weren't loaded by this app. The developer's screenshot
  still shows both files on record, User IR 1 `Marshall 1` and SnapTone 51
  `Jcm800`. Other software's files are left out on purpose (`DESIGN.md`,
  2026-12-24), so their rows just became empty.
- **Fake GP-50, same steps:** two of other software's files deleted: no message at
  all. Two of ours deleted: "2 places have changed since this app loaded them.",
  both rows marked Missing with "Sort out…".
- **Shortcoming found:** Check for changes never says its result, so "nothing
  changed" and "something changed that isn't ours" look the same. Proposed to the
  developer: always say the result, and remember the last read so deletions of
  other software's files are named too. Not built; waiting for an answer.
- **Test 4 is still open** on both pedals: it needs one of our own files deleted.
- The local server had stopped by itself again (the app's log: "was stopped by the
  app"); started again.

## 2026-12-25: Every outside change is pointed out

- **Developer's answer to the entry above:** the whole point is to notice changes
  made without our app: a deleted, an added or a changed file, each flagged and
  with its own choices. This replaces Claude's narrower rule of 2026-12-24.
- **Built** (`withNew` in `src/core/record.js`; "Sort out…" in `src/ui/app.js`;
  the table in `DESIGN.md`). Check for changes now always says its result.
- **Also changed:** "Missing" is now "Deleted"; "Keep what's there now" and "Leave it
  empty" became "Add its file…", "Ignore" and "Remove from record". A pedal with
  several new files has one button to ignore them all.
- **Tests:** 73 pass (2 new, 2 changed to the new rule). Four deliberate breaks in
  copies (other software's deletions ignored, new ones not flagged, a settled file
  turned new again, saved again at every look): each failed a test.
- **On the page, fake GP-50:** the developer's own test (one IR and one SnapTone of
  other software deleted) now says "2 deleted". Also right: add, ignore, load
  again, remove, ignored then changed again, and a second GP-50.
- **Fake GP-200:** new, changed and deleted all shown.
- **Not tested:** real pedals (test 4).
- **Can't be found:** the two files deleted before this version, as nobody had
  recorded them.

## 2026-12-25: Test 4 passed on both pedals (developer)

- **Developer:** "Test 4 passed on both pedals", with test version 6.
- **What the saved records show** (`NAM-IR-Test`, read only):
  - GP-50: 7 files of other software noted as new at 13:48; User IR 1 loaded again
    by the app at 13:50. So noticing a deleted file and loading it again works on
    the real pedal.
  - GP-200: 9 files noted as new at 13:52, and nothing saved since. A check alone
    saves nothing, so the record can't show what was flagged; User IR 2 wasn't
    loaded again from the app. The developer deleted it for the test,
    so it's off the pedal until it's loaded again.
  - Both: all the new files are still marked new. "Ignore", "Remove from record"
    and "Add its file…" haven't left a trace, so on real data folders they rest on the
    tests with fake pedals.
- **Next:** test 5 (backups in Edge), the listening test, the choices in `REVIEW.md`.

## 2026-12-25: Test 5 passed (developer), help brought up to date

- **Developer:** the backup and restore tests all worked in Edge. The USB unplug
  step was skipped, so an unplugged drive is still untested on a real one.
- **On disk (read only):** the restored folder's two pedal records, file list and both
  saved files are byte for byte the same as the original's. Two zips for today:
  one from each data folder, as designed (a folder only replaces its own).
- **Edge loads:** a NAM into GP-200 AMP SnapTones 1 and 2 at 14:17, each recorded.
  GP-200 User IR 2, deleted for test 4, hasn't been loaded again.
- **Help:** Quick start, What the app keeps, Using Valeton's software too, After a reset
  and both "i" texts now fit the new, changed and deleted marks. 73 tests pass.

## 2026-12-25: "Back up now" replaced by "Try again"

- **Why:** the developer asked what the button is for, now that every change is
  backed up. Only a failed backup needs one, so it shows only then.
- **On the page, fake GP-50:** no button while backups work; backup folder deleted, then
  a change: "Try again" appears; pressed with the folder still gone, it says so
  and stays; pressed with the folder back, one zip is made and it goes. 73 pass.
- **GP-200 User IR 2** is on the pedal again (developer, seen on the pedal and in
  Valeton's software). Our record has no load by the app since Dec 24, so an entry
  above that says it's missing was wrong. How it was put back isn't known; the
  developer doesn't recall and isn't worried.

## 2026-12-25: Status (superseded the same day)

See the last entry.

## 2026-12-25: The GP-50's factory SnapTones (1-50) can be replaced

- **Developer's rule:** "If Valeton allows it, we should." They replaced SnapTone 50
  with Valeton's software (`Jcm800`).
- **What the pedal reports** (the app's log, 15:21, firmware 1.1.0): SnapTone 50 is flag
  0, `Jcm800`, just like a user's own; the other 49 are flag 1. On 2026-12-23 it was
  flag 1, `Piezo SIM`. So flag 0 means "loaded by the user" in 1-50 too.
- **Built:** places 1-50 can be loaded, are listed in number order (first
  after the user's own, where the developer missed them; Valeton Suite uses number
  order), and are tracked like the others. The factory one being back counts as "Deleted".
- **An assumption, still to be tested:** our message for place 50 is the published one
  for 51-80 with a lower place number. The published code never uses it below 51,
  and we have no capture of Valeton's. Hence the first try on a place whose factory
  contents are gone already; every place is read again after a load.
- **Tests:** 74 pass (1 new). Three deliberate breaks were caught. Page tried with
  the fake GP-50: replaced, ignored, reset, removed, not connected.
- **Step 1 passed (developer, 2026-12-25, 16:20):** our app loaded `Jcm800.nam` as `Jcm800-2`
  into SnapTone 50 on the real GP-50, and the record has it (by this app, with the
  earlier `Jcm800` as history). The app records a load only once the pedal has taken
  every piece. So the published message works for a factory place too. How it sounds
  wasn't reported. (An earlier load, `Fifty`, was made with Valeton's software.)
- **Test plan, GP-50 (developer):** 1. load a NAM into SnapTone 50 from our app, under a
  new name. 2. Factory reset. 3. Connect: SnapTone 50 should be `Piezo SIM` again, and
  the log's 50 factory names are compared with `tests/fixtures/real-replies.json`.
  4. Everything on record shows as Deleted; one button loads back what the app has.

## 2026-12-25: The page stuck on "Loading…" after an update

- **Seen (developer):** F5 after test version 8, and the page stayed on "Loading…".
- **Cause:** the server's log shows Edge asked for `/` and `app.js` only, and used its
  own older copies of the rest. The new `app.js` needs something the older
  `uploads.js` doesn't have. Recreated with one old file in a copy. Python's
  server says nothing about keeping copies, so the browser decides.
- **Fixed:** `serve.js` (`npm run serve`, `.claude/launch.json`) says "no-store"; a page
  that can't start says so, with Ctrl+F5. 75 tests pass (1 new).
- **For the PWA stage:** GitHub Pages lets browsers keep files for some minutes, so the
  same mix can happen there after a release. The service worker must hand out one
  version's files as a set.

## 2026-12-25: "The converter stopped: it couldn't start"

- **Seen (developer):** loading a NAM into SnapTone 50, twice. The log has the two errors
  and no upload: nothing was sent.
- **Cause:** the local server had stopped with the browser pane in the Claude app. The page
  was still open, but the converter's file is fetched only when a NAM is loaded. The
  converter itself is fine: `Jcm800.nam` for the GP-50, 2,696 bytes in 42 s.
- **Fixed:** the server now runs on its own, not from the pane; the message says nothing was
  sent and to reload.
- **For the PWA stage:** the converter and the files it needs belong in the offline set, so an
  open page never depends on the server.

## 2026-12-25: Factory reset of the GP-50 (developer)

- **From the app's log, 16:24:** 100 of 100 places read. All 50 factory SnapTones have the
  same names and flags as on 2026-12-23, including 50, `Piezo SIM`, which our app had
  replaced. All 20 User IRs are empty.
- **One left:** SnapTone 56 `Val Amp` is still loaded; the other user SnapTones (51, 53,
  55, 80) are gone. It's the one with Valeton's own conversion, sent by us on Dec 23.
  Valeton Suite and the pedal itself show it as well (developer). Cause unknown (Q24).
- The Load window now says what a reset does.
- **After the reset (developer: "everything worked"; the saved record agrees):** "Load 2
  files again" put `Marshall 1` and `Jcm800` back at 16:34, and six lost files known
  only by name were removed from the record. So loading back after a reset, the
  reason the app exists, works on the real GP-50.

## 2026-12-25: Status (superseded 2026-12-26)

- **Done:** tests 4 and 5 passed (USB unplug step skipped). Every file deleted, added or
  changed outside the app is pointed out. The GP-50's SnapTones 1-50 can be loaded.
  Loading back after a factory reset works on the real GP-50. Suite 75 pass; test
  version 11.
- **Next: make the app installable (PWA)**, asked for by the developer. Look first
  at how the Patch Manager does it (`../GP-200-GP-50-Patch-Manager/`:
  `manifest.webmanifest`, `sw.js` and its tests; same author, same licence). The
  shared-host rules (B8, `CLAUDE.md`) apply: no manifest `id`, own cache and
  storage prefix, deletes only its own caches, a test for the `id`. The file list
  and version for offline use come from a tool, and a test fails when stale.
  - One version's files must be handed out as a set, or the page gets stuck (entry
    "The page stuck on Loading").
  - The converter's files belong in that set too, so an open page never needs the
    server (entry "The converter stopped").
  - It can be built and tried on localhost.
- **The server:** `npm run serve` (`serve.js`, port 8010). Started from the Claude app's
  browser pane, it stops when the pane closes, so start it on its own.
- **Before publishing on GitHub Pages:** only the developer's OK. Settled 2026-12-25: the
  write rules, the names of the app and the suggested folders, and the sentence that
  files aren't sent anywhere.
- **Also with the developer:** review of the help, sound of the Edge loads, the
  other choices in `REVIEW.md`.
- **Open:** Q24, `Val Amp` survived the factory reset, cause unknown. The developer
  doesn't want it dismissed.
- **Purged 2026-12-26** (developer's OK, to the Recycle Bin): testing folders
  `2026-12-24_names-and-bad-files` and `2026-12-24_backup-restore`. Keep `2026-12-23_upload-test` while Q24 is open: its logs
  show how `Val Amp` was sent. The developer's own test folders in Documents
  (`NAM-IR-Test`, its `-Backup`, and `Nam-IT-Test-Backup-Restore`) are theirs.

## 2026-12-26: The backup folder is asked for first; Save log moves to Help

From the developer's review of the help. All three changes agreed before building:
- **Quick start, first step:** the developer's wording ("Pick an empty folder or create a
  new folder ... copies of all the IRs and NAM files"), plus the record. The app's first
  screen says the same.
- **Backup folder:** the developer saw that backups look automatic but none is made
  until a folder is chosen. Before, only a grey line on Home said so, and only once a file
  was loaded. Now a second step asks for it before anything else can be done
  (`src/ui/backup-notice.js`). Not required, because some people have one drive, or a
  data folder that's already in OneDrive. The answer "without" is kept as
  `withoutBackups` in `settings.json`.
- **Save log:** gone from the foot of every page. Help has "Report a problem" (saves the
  log, opens GitHub's form with the log's name filled in) and "Save log only".

**Claude's own choices on the way:** choosing a backup folder before there's any data
makes no backup, since an empty one would count as one of the five days and could push out
an older one from another data folder. The pedals' pages show the other backup warnings
too (folder not open, last backup failed). The Backup page no longer says "The app backs
up after every change" while no folder is chosen.

**Tested:** 78 pass (3 new); five deliberate breaks were each caught. In the page with
the fake pedals: a new start without backups, a reload (not asked again, still warned),
choosing a folder from the GP-50's page (backed up at once), choosing it at the step (first
backup on connecting), the data folder chosen by mistake (refused, asked again), and a
restore (not asked). **Doesn't prove:** the report button in Edge. The link and the
file were caught by a script instead of opening GitHub.

For trying a new start: `http://127.0.0.1:8010/?fake` has its own storage, apart from
`localhost:8010`.

## 2026-12-26: Status (superseded the same day)

- **Done:** the help changes above; test version 12; suite 78 pass.
- **With the developer:** a look at the new step, the warning and the help (`REVIEW.md`,
  test 6), before the installable version is started (developer, 2026-12-26).
- **Next: make the app installable (PWA).** What it has to do is in the status of
  2026-12-25, "Next".
- **Before publishing on GitHub Pages:** only the developer's OK.
- **Also with the developer:** sound of the Edge loads, the other choices in `REVIEW.md`.
- **Open:** Q24 (`Val Amp` survived the factory reset). Keep the testing folder
  `2026-12-23_upload-test` meanwhile; it's the only one left.
- **The server:** `npm run serve`, on its own, not from the Claude app's browser pane.

## 2026-12-26: Installable, and works offline

The developer looked at the new first steps and help ("Looks right"), so this was started.
`DESIGN.md`, "Installed app", says how it works. Nothing is published.

**Goal and pass criteria** (Claude's): Edge finds nothing against installing it; with no
server the page opens and the converter loads; an update never mixes versions, nor
takes files from an open window.

**Different from the Patch Manager's worker**, both from what happened here on 2026-12-25:
- *An open page never needs the server.* The first visit's page is taken over at once
  (`clients.claim`), and a version's files are looked for in all our stored copies, so a
  new page has its converter while the older worker is still in charge.
- *A mixed set is never stored.* GitHub Pages can hand out the old page for some
  minutes after a publish; the worker checks that the page names its own folder.

**Tested in Edge 160** (separate, no window, empty profile, pretend pedals), all as wanted:

| Step | Page's version | Converter loads | Stored |
|---|---|---|---|
| First visit, then no server | 1 | yes | 1 (56 files) |
| Reloaded, no server | 1, from the copy in 5 ms | yes | 1 |
| Server has only version 2; first window still open | 1 | yes | 1 |
| Second window | 2 | yes | 1 and 2 |
| No server, both windows | 1 and 2 | yes, both | 1 and 2 |
| All closed, opened with no server | 2 | yes | 2 only |

Edge's own check lists no obstacle to installing. "Converter loads" means that it started and
answered; no NAM was converted offline.

**Suite:** 89 pass (11 new). Thirteen deliberate breaks each fail a test. Two needed a second
go: one had been a syntax error, and one made its test wait forever instead of
failing, so that test no longer waits for the page.

**Doesn't prove:** installing by hand, the installed window with real folders and pedals,
and GitHub Pages itself. The Claude app's browser pane refuses the worker on
localhost too ("unknown error occurred when fetching the script"); use Edge.

**Not made yet:** the GitHub workflow that publishes. With one, a push could publish, so it waits
for the developer's OK.

## 2026-12-26: Status (superseded by the next)

- **Done:** the backup folder is asked for first, Save log is in Help, and the app can be
  installed and works offline. Test version 13; suite 89 pass.
- **With the developer:** install it by hand and use it with a pedal (`REVIEW.md`, test 7).
- **Next:** publish on GitHub Pages, with the developer's OK: a workflow that runs the
  tests, then `tools/make-site.js`; a release number; README and help brought up to date.
- **Before that, worth deciding:** Q26, two windows at once.
- **Also with the developer:** sound of the Edge loads, the other choices in `REVIEW.md`.
- **Open:** Q24 (`Val Amp` survived the factory reset). Keep the testing folder
  `2026-12-23_upload-test` meanwhile. `2026-12-26_installable` can go after test 7 (ask).
- **The server:** `npm run serve`, on its own, not from the Claude app's browser pane.

## 2026-12-26: One window at a time; published

**One window (Q26).** The browser's own lock (Web Locks), held until the window closes, however
it closes. Tried in the separate Edge with pretend pedals: the second window says the app is open
elsewhere; when the first closes it carries on by itself and has the pedal the first had
connected; a reload shows no such message; the real mode and `?fake` don't hold each other up.
Suite 91 pass (2 new); three deliberate breaks each caught.

**Published** at the developer's request, to try installing from the real address instead of a copy
on localhost: <https://donpark2000.github.io/GP-200-GP-50-IR-NAM-Manager/>, "test version 14". Not
announced.

**Wrong, see the next entry: Bluetooth works on the PC** (developer, 2026-12-26): the GP-50 connected to our app over
Bluetooth on this computer, with nothing changed. Whether a file was also loaded that way
isn't recorded yet. The app's texts still say USB.

**What's known for the tablet** (Q27; from searches and the Patch Manager's journal, nothing tried):
- Folders: caniuse lists `showDirectoryPicker` for Chrome on Android at version 155. Older
  versions: conflicting. Without it our app says so as soon as it opens.
- Bluetooth MIDI: Android's ordinary Bluetooth screen is said not to connect BLE MIDI devices; an
  app such as MIDI BLE Connect does. Whether Chrome then lists it: no source found.
- The Patch Manager on the developer's Galaxy Tab A (Android 11): MIDI permission had been
  refused earlier and had to be reset in Chrome's site settings. All apps on
  `donpark2000.github.io` share that permission.

## 2026-12-26: Status (superseded by the next)

- **Done:** backup folder asked for first; Save log in Help; installable and offline; one window at
  a time; published as test version 14. Suite 91 pass.
- **With the developer:** install from the published address and use it with a pedal (`REVIEW.md`,
  test 7), then the tablet with Bluetooth (Q27, test 8).
- **Next:** what those tests show; the texts that say USB, once Bluetooth's reach is known; then the
  release: its number, and README and help without "test version".
- **Also with the developer:** sound of the Edge loads, the other choices in `REVIEW.md`.
- **Open:** Q24 (`Val Amp` survived the factory reset). Keep the testing folder
  `2026-12-23_upload-test` meanwhile. `2026-12-26_installable` isn't needed any more (ask to purge).
- **The local server:** `npm run serve`, on its own, not from the Claude app's browser pane.

## 2026-12-26: Installed; Bluetooth doesn't reach the app

**The published app checked** in a separate Edge after publishing: served from `v/218d5fa/`, 57 files
stored, converter starts, no obstacle to installing, fits an 800-pixel-wide screen.
**Installing works** (developer, Edge, from the github.io address). Not reported: the second tab and
Wi-Fi off steps of test 7.

**Bluetooth does not work, on the PC or the tablet** (developer). The earlier success was probably
the USB cable, still plugged in (developer). Valeton Suite does connect to "GP-50 BLE".

**Why, on the PC.** Windows has two MIDI interfaces. Listed on this PC with the GP-50 paired and also
plugged in by USB (names only; nothing opened or sent):

| Interface | GP-50 by USB | "GP-50 BLE (Bluetooth MIDI IN/OUT)" |
|---|---|---|
| WinMM (old) | yes | no |
| WinRT (newer) | yes | yes |

The app's log from the PC (18:28, no USB) says "MIDI ports: none", which fits Edge using WinMM. Web
reports say that's the default in Chrome and Edge, and that the flag `#use-winrt-midi-api` changes it;
one guide says the newer interface can hang on SysEx. The flag wasn't tried here. If both ports were
ever listed, our app would say "Two GP-50s are connected".

**The pedal's two Bluetooth devices:** by their names and services, "GP-50 Audio" is for sound and
"GP-50 BLE" has the MIDI service (`03b80e5a-...`). Windows shows the BLE one as paired but not
connected; probably normal until a program opens it.

**The tablet:** no log from it here. A Chromium report (issue 40480119) says that Chrome on Android
doesn't list Bluetooth MIDI devices until another app has opened them. Its present state wasn't confirmed.

**Another route: Web Bluetooth.** The page talks to the pedal's Bluetooth MIDI service itself, with
the browser's own device chooser: no flag and no helper app. From reading, not tried:
- The MIDI service isn't on Web Bluetooth's list of blocked services (checked 2026-12-26).
- `davidfalcaoneto/Editor_GP-5_GP-50` (custom licence) and `helvecioneto/gp5-wc` (GP-5; Apache-2.0)
  connect that way. The first says the SysEx messages are the same as by USB, wrapped in packets
  `80 80 F0 ... F7`; it hasn't confirmed all of it on hardware.
- Valeton's GP-50 manual says its phone app imports NAMs and IRs, so the pedal should take them by
  Bluetooth. Whether the messages are the same as by USB: not known.
- Not known: speed, how long replies are split up, and whether the GP-200 has any of this.

**Backup folder refused once (Q28).** The browser said the existing backup folder held system files;
"choose another folder" and the same folder then worked (developer). The message is the browser's, and
the app isn't told, so the log only has the success. Edge and Chrome are reported to say this for the
Documents and Downloads folders themselves, and our chooser first opens in Documents. So the first
press may have picked Documents and not the folder in it; not proven.

## 2026-12-26: Status (superseded by the next)

- **Done:** published as test version 14; installing works. Suite 91 pass.
- **With the developer:** go-ahead for Bluetooth by Web Bluetooth (Q27). Proposed: first connect
  and read names only, tried on the PC and the tablet; loading only after that works.
- **Then:** the texts that say USB; the release: its number, README and help without "test version".
- **Also with the developer:** the rest of test 7 (second tab, Wi-Fi off), sound of the Edge
  loads, the other choices in `REVIEW.md`.
- **Open:** Q24 (`Val Amp` survived the factory reset); keep the testing folder
  `2026-12-23_upload-test` meanwhile. `2026-12-26_installable` isn't needed any more (asked to purge).
- **The local server:** `npm run serve`, on its own, not from the Claude app's browser pane.

## 2026-12-26: Loose ends before 1.0.0

**Test results (developer).** Test 7 passed: installing, and working offline. The second-window
message was seen on the tablet: Chrome was still open when the installed app started. **The tablet
connects by USB cable**, not over Bluetooth; no file has been loaded from it. Sound: closed; the
developer has no reference to judge by, and if a file makes sound, it works.

**Two pedals of one model: a gap found and fixed.** Every read and load was already refused while two
were connected. But the app only noticed when a model went altogether. Plug in a second GP-50, unplug
the first, and it went on with the first one's record and sent to the second. Now any change in the number
of a model's ports drops its connection, and it has to be connected again. A window says so while
there are two. Not tried with two real pedals (there's one of each).

**An ID patch or file on the pedal** (developer's idea, and doubted by them): not done. It takes a place,
goes in a factory reset, and would mean writing patches, which is out of scope. The names already on the
pedal do the same job, and are what the record is picked by.

**A name used twice:** the Load window's warning now has a button with a free name ("Mesa 2").

**Checked:** suite 94 pass (87 and 7; 3 new); four deliberate breaks each caught. On the page with
pretend pedals: the name button and the load after it, a second GP-50 plugged in while connected
and before connecting, then unplugged.

**Purged** (developer's OK): the `2026-12-26_installable` testing folder, to the Recycle Bin.

## 2026-12-26: Waiting for the developer's answers before 1.0.0

Put to the developer at the end of the day; they'll answer in the next session. All are Claude's
proposals: nothing here is decided, and `CLAUDE.md` and the skill are unchanged.

**Release (asked as one question):** refuse the GP-200LT and GP-200JR when connecting, with a message
that they aren't supported (Q29); then publish 1.0.0 and create the GitHub release `v1.0.0`.

**Two choices explained, not confirmed:**
- *Full history:* load B over A and the app keeps A's file and shows "Before: A", so A can be loaded
  again. Alternative: only the last one. Proposed: keep all; files are small and old ones can be deleted.
- *Plain JavaScript:* alternatives are TypeScript (catches more mistakes) or a framework such as React
  (suits bigger screens); both add tools to install and update. Proposed: stay.

**Rules review (`CLAUDE.md`):**

| | Rule | Proposal |
|---|---|---|
| R1 | Patch, global settings and long write run rules | Move them out: they apply to nothing now. `RULES-REVIEW.md` keeps most of them; check that none is lost |
| R2 | "No delete, no rename, for the first release" | Keep for all of 1.x |
| R3 | Using other websites: undecided (B6, Q15) | Settle: the app uses none |
| R4 | Word for where an IR or SnapTone is kept: undecided | "Place", as the app already says |
| R5 | GitHub Pages rules "if hosted there" | It is now: drop the "if" |

**Lessons for the standards skill** (full text under "Proposed additions to the standards skill"):

| | Lesson | Proposal |
|---|---|---|
| L1 | Check which route a success took | Add |
| L2 | A field's name in someone's code doesn't prove what it holds | Add to an existing rule |
| L3 | A web app's files must arrive as one set | Add, `WEB-UI.md` |
| L4 | One clear way to do a thing; anything pressable looks pressable; show what the user can do | Add as one rule, `WEB-UI.md` |
| L5 | Read the earlier project's notes before researching | Add to an existing rule |
| L6 | Test steps that tick themselves; start a wait's clock at the right moment | Keep watching |
| L7 | Look before creating a file | Drop: Claude's tools enforce it |

For accepted lessons: read `REGISTER.md` first, change the `ai-dev-practices` repo, and remind the
developer to upload the new zip.

## 2026-12-26: Status (superseded 2026-12-28)

- **Done:** everything for 1.0.0 is on `main`: `src/version.js`, README, help. The published
  app is still test version 14.
- **Before publishing:** Q29, GP-200LT and GP-200JR.
- **With the developer:** the answers listed in the entry above. Show them again in the first
  reply; they may answer "all yes" or by number.
- **Then:** Q29 with a test, publish (`gh workflow run Site`), check the live site, and the release.
- **After that, in a session of its own:** Bluetooth (Q27): connect and read names only at first, on the
  PC and the tablet.
- **Open:** Q24 (`Val Amp` survived the factory reset); keep the testing folder
  `2026-12-23_upload-test` meanwhile. Q28, the backup folder refused once.
- **The local server:** `npm run serve`, on its own, not from the Claude app's browser pane.

## 2026-12-28: The answers, and 1.0.0

**The developer said yes to every proposal** in "Waiting for the developer's answers": the release,
the two choices, rules R1-R5, and the lessons as proposed there.

**GP-200LT and GP-200JR (Q29):** refused on connecting, on the Home page: "This is a GP-200LT. The app only
supports the GP-200 and GP-50." The check comes right after the pedal says what it is, so that question
is the only message sent. Every read passes it, so a load checks it too. Claude's addition: any other
model number is refused as well. Our GP-200 answers 2 (`tests/fixtures/real-replies.json`).
*Not proven:* that a real LT or JR answers 3 or 4. The numbers come from published code; there's no such pedal here.

**Checked:** suite 99 pass (94 before; 5 new). With the check taken out, exactly the four tests of it
fail. On the page with pretend pedals: types 3, 4 and 9 refused with one message sent each, and the
GP-200 and GP-50 still connect.

**Rules:** the ones for patches, global settings and long write runs are now in `RULES-REVIEW.md`, "Set
aside", word for word. What also applies to IRs and SnapTones stayed in `CLAUDE.md`: nothing on the
pedals is precious, how reads are repeated, stop and report.

**Published:** `gh workflow run Site`, commit ef13105; then the GitHub release `v1.0.0` on that commit.
Checked on the live site: 59 files compared with a local build of the same commit, 58 the same; the other
(`pedal-gp50.svg`) differed only in line endings here, and the live one matches git. With pretend pedals the
GP-50 and GP-200 connect and an LT is refused; nothing is fetched from another site. The offline worker runs in
real Edge and stored its 57 files; the Claude app's browser pane refuses it, as noted on 2026-12-26.
*Not tried:* the published version with the real pedals.

**The standards skill** is updated, and saved to the developer's claude.ai account with `SavePlugin`, as agreed on
2026-12-20. No zip to upload.

## 2026-12-28: Status (superseded by the next)

- **Done:** 1.0.0 is published and released. No proposals are waiting for an answer.
- **Next, in a session of its own:** Bluetooth for the GP-50 (Q27): connect and read names only at first, on the
  PC and the tablet.
- **Optional check by the developer:** open the installed app, look for "version 1.0.0 (ef13105" in a saved log,
  and connect both pedals.
- **Open:** Q24 (`Val Amp` survived the factory reset); keep the testing folder `2026-12-23_upload-test`
  meanwhile. Q28, the backup folder refused once.
- **The local server:** `npm run serve`, on its own, not from the Claude app's browser pane.

## 2026-12-28: Bluetooth trial: reading names

The developer chose to do it in the same session as the release.

**Goal:** can the app reach the GP-50 by Bluetooth through Web Bluetooth, and read the same names as by USB?
Reading only; nothing is loaded this way yet.

**Pass, on the PC (Edge), with the USB cable unplugged:** two reads in a row by Bluetooth, each 100 of 100
places, and "none changed" against a read by USB just before. **Then the same on the tablet.**
**To learn from the log:** how long a read takes, how the pedal splits its replies into packets, whether any
had to be asked again, and whether the pedal's name shows in the browser's window.

**Which route it took** can't be mistaken this time: the Bluetooth button only uses Web Bluetooth, never a MIDI port.

**Found in published code first:**
- `davidfalcaoneto/Editor_GP-5_GP-50` now says that Bluetooth works on a real GP-50: patches loaded live, saved and
  read back, 2026-11-19. On 2026-12-26 we noted it hadn't confirmed all of it. Its licence is now MIT, not custom.
- `helvecioneto/gp5-wc` (GP-5) asks for the IR and SnapTone names by Bluetooth with exactly our bytes, after `80 80`.
- Not published, as far as seen: loading an IR or a NAM by Bluetooth.

**Built:** `src/core/ble-midi.js` gives a Bluetooth pedal the same `input` and `output` as a USB one, so the reader and
its list of allowed messages are unchanged. Only a device named GP-50 is used. A request must fit one packet of
20 bytes, which the three reads do; loading files would need more. The time limit for a reply is 10 s instead of 2.5 s,
a guess. `check.html` has a button for it, and compares each read with the one before, whichever way it was made.

**Checked:** suite 108 pass (9 new). The pedal's real replies, recorded by USB, are cut into packets of six sizes and put
back together, with every possible time stamp. Lost packet, lost connection, refused write, wrong device and no answer each
end as they should. Three deliberate breaks were each caught. **Not proven:** anything about the real pedal. The pretend one's
packets (`src/dev/fake-bluetooth.js`) come from the BLE-MIDI format; correct them from the first real log.

**The tablet** needs an `https` address for Web Bluetooth, so the trial page would have to be published. To ask after
the PC test.

## 2026-12-28: Status (superseded by the next)

- **Done:** 1.0.0 is published and released. The Bluetooth trial page is built, not published.
- **With the developer:** the PC test in the entry above. Log to `2026-12-28_bluetooth` in the testing folder.
- **Then:** if it passes, ask to publish the trial page for the tablet. If both pass, decide about loading files by
  Bluetooth. If it fails, the log says at which step.
- **Optional check by the developer:** open the installed app, look for "version 1.0.0 (ef13105" in a saved log,
  and connect both pedals.
- **Another session** is auditing the standards skill in `ai-dev-practices` (started 2026-12-28).
- **Open:** Q24 (`Val Amp` survived the factory reset); keep the testing folder `2026-12-23_upload-test`
  meanwhile. Q28, the backup folder refused once.
- **The local server:** `npm run serve`, on its own, not from the Claude app's browser pane.

## 2026-12-28: Bluetooth on the PC, first try: the pedal is found, then the connection drops

**The developer's try:** the read by USB was fine (100 of 100, 0.3 s). By Bluetooth, Edge's window closed four times with
nothing chosen, so the page never got as far as connecting. The log can't say what the window listed.

**Looked at from here,** with the USB cable out (reads only; no MIDI message was sent):

| Check | Result |
|---|---|
| Listening for 25 s with a small Windows program | "GP-50 BLE" heard 216 times, strong (-57 dBm), offering the MIDI service |
| The trial page in a separate Edge, its window read by a script | Listed: for a moment as "Unknown or unsupported device (C3:22:...)", then as "GP-50 BLE" |
| The page connecting to it, twice | Connected in 0.4 and 0.1 s. Lost about 10 s later, while asking for the services |
| Windows asked for the services itself, twice, without Edge | Connected, then "Unreachable" after 10 s, both times |

**So it isn't our page or Edge.** Windows can't talk to the pedal beyond the first contact, and has never listed any
service for it. **Likely cause, not proven:** the pairing Windows keeps (made 2026-12-26 18:32, after several rounds of removing
and pairing). Windows then insists on encryption with a key that the pedal may no longer have. The other project's page connects
without pairing. This also puts a question mark on the note of 2026-12-26 that "paired but not connected" is probably normal.

**Next test.** Checks: whether the pairing is the cause. Remove "GP-50 BLE" in Windows, don't pair it again, and repeat the read.
If the services are then found, that was it. If not, the pairing is ruled out, and the tablet or phone is the next comparison.

Logs in `2026-12-28_bluetooth`: the developer's, and `claude-headless.log`.

## 2026-12-28: Status (superseded by the next)

- **Done:** 1.0.0 is published and released. The Bluetooth trial page is built, not published.
- **With the developer:** remove "GP-50 BLE" in Windows' Bluetooth settings, without pairing it again. Then Claude
  can run the same read from here (entry above).
- **Then:** if it passes, ask to publish the trial page for the tablet. If both pass, decide about loading files by
  Bluetooth. If it fails, the log says at which step.
- **Optional check by the developer:** open the installed app, look for "version 1.0.0 (ef13105" in a saved log,
  and connect both pedals.
- **Another session** is auditing the standards skill in `ai-dev-practices` (started 2026-12-28).
- **Open:** Q24 (`Val Amp` survived the factory reset); keep the testing folder `2026-12-23_upload-test`
  meanwhile. Q28, the backup folder refused once.
- **The local server:** `npm run serve`, on its own, not from the Claude app's browser pane.

## 2026-12-28: Bluetooth on the PC: it reads, without the pairing

**With "GP-50 BLE" removed from Windows (18:10:27) and not paired again, the developer's next read worked:** 100 of 100 places
in 2.1 s, no re-reads, none changed against the read by USB. USB takes 0.3 s. The old pairing was the only thing we know to have
changed; whether the pedal was also turned off and on wasn't reported. So the pairing is very probably the cause.

**Not reliable yet: about every other connection fails.** Repeated reads from here, in a separate Edge:

| Read | Pause before | Result |
|---|---|---|
| A1 | - | fine |
| A2 | 0.3 s | lost while looking for the service |
| B1 | - | not finished when looked at after 21 s; unclear |
| B2, B3 | 5 s | lost, fine |
| B4, B5 | 2 s | lost, fine |
| B6 | 0.3 s | lost |
| B7 | 0.3 s | not finished after 21 s; unclear |

A longer pause doesn't help. The run was cut off before its log was saved, so B is from its printed lines only. The pass mark, two
reads in a row, is **not met**.

**Built, not yet tried on the pedal:** when the link drops while connecting, it's made again, up to 3 tries. Nothing has been
sent to the pedal by then.

**What the pedal's packets look like** (the developer's log; now in `tests/fixtures/real-replies.json`): the same messages as by
USB, in pieces of 100 bytes instead of 19. Each message is whole in one packet of up to 212 bytes, as `80 80 F0 ... F7`, with no
time stamp before F7. About one packet every 0.1 s, so about 2 KB a second from the pedal. The pretend pedal now does the same.

**Suite:** 110 pass (2 new).

**Valeton Suite on the PC doesn't connect** (developer), and didn't before today's change either. Asked whether our app was
holding the pedal: no. At 18:16 Windows had it as disconnected, it was announcing itself, and nothing of ours was running.
*Likely, not proven:* Valeton Suite reaches it through Windows' own MIDI port, which exists only while the pedal is paired
(2026-12-26: that port was listed, and Valeton Suite connected). The old pairing was broken, and now there's none.
If so, **a fresh pairing should bring Valeton Suite back, and the question is whether our page then still works.** A user would
want both. The pedal showed "paired" long after our read (developer); not explained.

## 2026-12-28: Status (superseded by the next)

- **Done:** 1.0.0 is published and released. The Bluetooth trial page is built, not published.
- **With the developer:** pair the GP-50 with Windows again, then try Valeton Suite on the PC (entry above).
- **Then Claude:** repeated reads on the pedal, with the pairing in place, and with "connect again" built in. Only when the
  developer isn't using the pedal: it takes one connection at a time, as far as seen.
- **Then:** if they pass, ask to publish the trial page for the tablet. If both pass, decide about loading files by
  Bluetooth.
- **Optional check by the developer:** open the installed app, look for "version 1.0.0 (ef13105" in a saved log,
  and connect both pedals.
- **Another session** is auditing the standards skill in `ai-dev-practices` (started 2026-12-28).
- **Open:** Q24 (`Val Amp` survived the factory reset); keep the testing folder `2026-12-23_upload-test`
  meanwhile. Q28, the backup folder refused once.
- **The local server:** `npm run serve`, on its own, not from the Claude app's browser pane.

## 2026-12-28: The pedal is only reachable by Bluetooth in pairing mode

**The developer's result:** Valeton Suite on the PC didn't connect, and neither did our page. "It seems fragile and dependent on a
specific sequence that is not clear to me." Windows recorded no new pairing after 18:10.

**The pedal has a pairing mode**, which Claude didn't know; the developer mentioned it. Listening for 12 s at a time, connecting to nothing:

| Time | Pairing mode | Heard |
|---|---|---|
| 18:20:07, 18:20:19, 18:20:32 | off (developer) | nothing |
| 18:20:44 | being switched on | "GP-50 BLE", 34 times |
| 18:22:35 | not touched since, as far as known | nothing |

So it's silent when pairing mode is off, and seems to leave that mode by itself within two minutes. This probably explains part of
the tries that failed today, in our page and in Valeton Suite: nobody knew whether the pedal was listening. *Not known yet:*
exactly how long the mode lasts, whether a connection ends it, and whether the dropped connections have to do with it.

**A failed measurement, not a finding:** two runs of repeated reads gave nothing, because of mistakes in Claude's own script.

## 2026-12-28: Status (superseded by the next)

- **Done:** 1.0.0 is published and released. The Bluetooth trial page is built, not published.
- **Bluetooth, under way:** repeated reads with the pedal in pairing mode (entry above). The developer finds it fragile, and
  the sequence it needs unclear. Decide from these reads whether it's worth going on with.
- **Optional check by the developer:** open the installed app, look for "version 1.0.0 (ef13105" in a saved log,
  and connect both pedals.
- **Another session** is auditing the standards skill in `ai-dev-practices` (started 2026-12-28).
- **Open:** Q24 (`Val Amp` survived the factory reset); keep the testing folder `2026-12-23_upload-test`
  meanwhile. Q28, the backup folder refused once.
- **The local server:** `npm run serve`, on its own, not from the Claude app's browser pane.

## 2026-12-28: Bluetooth in pairing mode: it reads every time, but not smoothly

**The run:** the pedal was put into pairing mode (heard 18:28:08) and read twice from here, one second apart. Log: `claude-repeated.log`.

| Read | Result | Time | On the way |
|---|---|---|---|
| 1 | 100 of 100 | 13.2 s | one piece of the SnapTone list missing; asked again |
| 2 | 100 of 100, none changed | 24.2 s, plus 3.5 s to connect | the link dropped once and was made again; a piece missing twice |

**The pass mark, two full reads in a row, is met,** but only through asking and connecting again.
- **Lost pieces:** in 3 of 5 tries at the SnapTone list, one of its 14 pieces never came (number 12, 12, 10, counted from 0). None in
  the two earlier logged reads. Noticed every time, so no wrong names were shown. Where they get lost isn't known.
- **The time** is mostly our own 10 s wait before asking again. Giving up after about a second of silence would bring it to 3-7 s.
- **Connecting again by itself works** on the real pedal: one dropped link, back in half a second.
- **Pairing mode** isn't ended by a connection: the pedal was still heard two minutes later, after both reads. How long it lasts wasn't found.

**Claude's recommendation: set Bluetooth aside, keep USB.**
- Reading alone isn't worth much; loading is the point. That's untried, nobody has published it, and it's far more data over a
  link that loses pieces. By USB a refused or unanswered piece is sent again; whether that is enough here is unknown.
- The user has to put the pedal in pairing mode each time, and Valeton Suite on the PC doesn't connect here either.
- USB reads in 0.3 s and also works from the developer's tablet.
- What would change this: a wish to load from a phone or a tablet with no cable, or someone publishing how Valeton's phone app does it.

The trial page and `src/core/ble-midi.js` can stay: the app doesn't use them.

## 2026-12-28: Status (superseded by the next)

- **Done:** 1.0.0 is published and released. The Bluetooth trial page is built, not published.
- **With the developer:** whether to go on with Bluetooth. Claude recommends setting it aside and keeping USB (entry above).
- **Optional check by the developer:** open the installed app, look for "version 1.0.0 (ef13105" in a saved log,
  and connect both pedals.
- **Another session** is auditing the standards skill in `ai-dev-practices` (started 2026-12-28).
- **Open:** Q24 (`Val Amp` survived the factory reset); keep the testing folder `2026-12-23_upload-test`
  meanwhile. Q28, the backup folder refused once.
- **The local server:** `npm run serve`, on its own, not from the Claude app's browser pane.

## 2026-12-28: Bluetooth set aside here; what it means for live control

**Developer:** Bluetooth is "not so important" for IRs and SnapTones, but much preferred to a cable for the live-control screen on
the tablet, a separate project (Q9; `..\Live-Pedal-Control\HANDOFF.md`, not started).

**Found since that handoff was written** (read in its README; not run by us): `davidfalcaoneto/Editor_GP-5_GP-50`, MIT, updated
2026-12-24, now has a stage screen for a tablet ("Ao vivo"): a button per module, CTL 1/2, tap tempo, patch changes, 2 banks of 4 patch buttons.
It runs in Chrome on Android by USB or Bluetooth. It says that its live commands were all tested on a GP-50 by USB, that changes
stay in the pedal's working memory until saved, and that the pedal reports changes made on it. By Bluetooth it reports only one test,
of writing a patch.

**What today's trial says about live control:** a button press is one short message, not a list of 14 pieces, so the slow reads
here don't predict it. Pieces lost on the way to us were seen only in the long list. *Not measured:* messages lost on the way to the
pedal, the delay of a button press, an hour's steadiness, and whether pairing mode is needed each time on Android.

**Suggested first step:** try that screen on the tablet before building anything.

## 2026-12-28: Status (start here next session)

- **Done:** 1.0.0 is published and released. The Bluetooth trial page is built, not published.
- **Bluetooth:** set aside in this app (Q27). Of interest for the separate Live Pedal Control project (entry above).
- **Optional check by the developer:** open the installed app, look for "version 1.0.0 (ef13105" in a saved log,
  and connect both pedals.
- **Another session** is auditing the standards skill in `ai-dev-practices` (started 2026-12-28).
- **Open:** Q24 (`Val Amp` survived the factory reset); keep the testing folder `2026-12-23_upload-test`
  meanwhile. Q28, the backup folder refused once.
- **The local server:** `npm run serve`, on its own, not from the Claude app's browser pane.
