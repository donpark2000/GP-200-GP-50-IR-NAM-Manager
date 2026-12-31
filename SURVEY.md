# Stage 1 survey: existing open-source Valeton editors

Date: 2026-12-20. Read-only: GitHub API metadata, READMEs, docs and file
trees, plus web search. Nothing was cloned, built or run, and no pedal was
connected. "Tests" means test files were counted in the file tree; none
were run. Activity is commits since 2026-11-20.

## Main finding

The protocols this project was going to work out in Stage 2 have mostly
been published already, in GPL-3.0 and MIT code:

- IR upload, NAM-to-SnapTone conversion and SnapTone upload
- global settings, and the Global EQ on the GP-200

They are published for both the GP-200 and the GP-50. Several editors also
confirm the premise of this project: the pedal can list and rename its IR
and SnapTone slots, but can't send their contents back (gp200-studio says
so in its README).

No editor keeps the database this project wants: a master copy of
everything on the pedal, including the files it can't give back. One
editor (VLTN Tone Studio) already holds part of it; see its entry.

## Candidates

| Repo | License | Pedals | Activity | Tests | IR / NAM upload | Globals | Notes |
|---|---|---|---|---|---|---|---|
| [grzmol/VLTN-Tone-Studio](https://github.com/grzmol/VLTN-Tone-Studio) | GPL-3.0 | GP-5, GP-50, GP-150/180, GP-200/LT/JR | 66 commits; 621 total; 4 contributors; 53 merged PRs from 5 people | 377 test files; byte-exact protocol suite (`test:toolkit`); a simulator for every model | Yes, both pedals: IR to 20 User IR slots; NAM A1/A2 converted to SnapTone and uploaded | Yes; GP-200 Global EQ write is experimental | Electron 43 + React 19 + TS; also runs in the browser. v1.1.0. Big scope (songs, stems, band, setlists). |
| [kabir0st/gp200-studio](https://github.com/kabir0st/gp200-studio) | GPL-3.0 | GP-200 | 82 commits; 203 total; 1 maintainer | 121 test files | Yes: WAV to User IR; NAM converted to SnapTone in the browser | Global EQ | Browser only, no backend. Backup before a write; restore lists what it would write. VLTN takes its GP-200 effect list from here. |
| [phash/gp200editor](https://github.com/phash/gp200editor) ("Preset Forge") | GPL-3.0 (LICENSE file; GitHub shows NOASSERTION) | GP-200 (GP-50 is an open issue) | 54 commits; 569 total | 846 Vitest tests + Playwright | **No**: issues #59, #62, #69 and #93 are still open. #93 decodes the upload payload as a "VTSI" container; multi-chunk transfer times out. | — | Next.js + PostgreSQL + S3: a hosted community site. Protocol notes say hardware-verified on firmware 1.8.0. |
| [Goaltoday/GP200_Custom_Editor](https://github.com/Goaltoday/GP200_Custom_Editor) | GPL-3.0 | GP-200 (also custom firmware) | 8 commits; 20 total | none found | NAM (32 slots, custom firmware) and IR | — | C#. Tied to the author's firmware mods. |
| [copperchain-labs/Live-Studio](https://github.com/copperchain-labs/Live-Studio) | GPL-3.0 | GP-200 | 3 commits total | none | NAM and IR, Android too | Global EQ, footswitches | Also flashes firmware. Repo looks like built output. Spanish. |
| [drewmerc302/valeton-gp50](https://github.com/drewmerc302/valeton-gp50) | MIT | GP-50 (GP-5) | 0 commits; dormant | 29 test files (pytest) | Lists every SnapTone and IR on the pedal, and which patches use each. NAM goes through a separate converter. | — | The author no longer has a pedal: checked against the tests only. Has `docs/` and `re/` protocol notes and captures. |
| [daverage/NamtoClo---GP50](https://github.com/daverage/NamtoClo---GP50) (fork of Goaltoday/NamtoClo) | MIT | GP-200, GP-5, GP-50 | active | 1 | SnapTone upload: GP-200 slots 1-10; GP-5/50 slots 51-80 | — | README describes the GP-5/50 SnapTone write: command 0x92, 19-byte chunks, CRC-8/SMBUS, nibble-encoded, one ACK per block. Validated on a GP-5. |
| [MarioSanzRodrigo/gp50-custom-studio](https://github.com/MarioSanzRodrigo/gp50-custom-studio) | GPL-3.0 (derived from drewmerc302's MIT code) | GP-50 | 12 commits | none | — | Global EQ | Spanish; custom firmware features. |
| [OpenGP5/Launchpad](https://github.com/OpenGP5/Launchpad) | MIT | GP-5 only | 31 commits | 27 test files; simulated pedal | Captures and IRs (OpenGP5 firmware) | — | Backs up the firmware's data on the pedal. Wrong pedal, but a useful reference. |

Skipped, because they have no license, are tiny, or cover only firmware or
other models: jmiskovic/webgp-200, rudywidmer/GP200-Studio,
mel0620/tonecircuit-releases, dax99993/GP-Editor (GPL-2.0, Dart, dormant),
mikeliddle/PRSTDecoder (a `.prst` decoder only), and the GP-5/GP-100
firmware mods. "No license" means none of their code can be copied.

**Added 2026-12-22** (README only; missed by the survey):
[Kaprrrr/gp200-tone-desk](https://github.com/Kaprrrr/gp200-tone-desk),
created 2026-09-27, GP-200 only, no licence shown by GitHub. The closest
to this project's smaller goal: reads the pedal's SnapTone and IR names
and lets the user note what each is, where it came from and good knob
settings. Kept in the browser, with a backup export. The README mentions
no keeping of the files themselves, no re-upload and no GP-50.

**Converters, checked 2026-12-22:** VLTN's and NamtoClo's NAM converters
follow Valeton's own method, worked out from its software; gp200-studio's is its author's own. See
`DEV_JOURNAL.md`, 2026-12-22, before using any of them.

## VLTN Tone Studio in more detail (the front-runner)

- **Already holds part of this project's idea.** A TONE3000 capture or IR
  downloaded in the app gets a local record (`meta.json`) with the files.
  That record holds a link to the pedal, slot and slot name it was sent to
  (`app/src/main/tone3000/records.ts`). There is one link per record, and
  a new link replaces the old one. It covers only TONE3000 downloads, not
  files the user brings, and it is not a whole-pedal mirror.
- **Backups** are folders of patches read from every slot. There is
  *Compare with pedal*, and a restore writes only the slots that changed.
  I didn't confirm whether IR/SnapTone files or global settings go into a
  backup.
- **Hardware proof is its weak spot.** Its own roadmap says only the GP-5
  is fully verified on hardware. GP-50 and GP-200 support follows decoded
  protocols and simulators, and the item "hardware verification" is
  blocked on someone with the pedals. The developer has both.
- **Contribution rules.** It has an automated "Slop check" that refuses
  `Co-authored-by:` trailers, AI tool files and instruction files, and
  chatbot filler. It requires Conventional Commits, a test with every
  change, and a changelog line. Contributions from this workflow would need
  those parts left out of the PRs.
- **Different style from the developer's own code.** It's
  Electron + React + TypeScript with a build step, and about 1,460 files.
  The developer's own projects are plain ES modules with no build.

## Options

1. **Contribute to VLTN Tone Studio.** It has the protocols, simulators,
   tests and both pedals, and already holds part of the database idea.
   Against: a database as the master copy changes its core. The developer
   would be working in someone else's large codebase and style, under
   their AI-trailer rules, and its maintainer sets the priorities.
2. **Long-lived fork of VLTN.** Full control. Against: it carries a large
   song/band feature set this project doesn't want, and it drifts from a
   fast-moving upstream (66 commits a month).
3. **Start fresh, small, and learn the protocols from published code.**
   The developer's own patch code (GPL-3.0) is the base. Facts for IR,
   SnapTone and globals come from VLTN, gp200-studio and NamtoClo. Their
   code can be copied with credit, because GPL-3.0 and MIT are both
   compatible with GPL-3.0. Stage 2 shrinks to verifying their protocols
   on real pedals instead of capturing from scratch. Against: some code is
   duplicated, and features VLTN already has get rebuilt.

## Recommendation

**Option 3, after first asking VLTN's maintainer.**

- **Open an issue or discussion on VLTN Tone Studio.** Describe the
  database idea, mention that the app already has slot links for TONE3000
  tones, and offer GP-50 and GP-200 hardware verification, which their
  roadmap needs. If they want the database in VLTN, reconsider option 1.
- **Meanwhile, build the database-first app fresh**, in the developer's
  plain-JS PWA style. Source IR, SnapTone and globals protocols from the
  repos above, and verify each on our pedals before any write. This keeps
  the end goal, a database as the master copy, at the core instead of
  bolted onto an editor built for something else.

## Styles (GP-200)

The developer explained this on 2026-12-20, with a screenshot of Valeton's
GP-200 editor. A style is a label assigned to a patch, chosen in the Patch
List's Style column and in the patch's Style field. The list is:

- `-` (none)
- 11 factory styles: Metal, World, Indie, Country, Rock, Funk, Pop, Blues,
  Jazz, Bass, Acoustic
- 8 user styles, numbered `00`-`07`, with names the user can change: the
  screenshot shows `07 test` in place of User8

What is published, all in gp200-studio's `src/core/SysExCodec.ts`
(GPL-3.0), which reads it from USB captures:

- **The patch's style** is a 16-bit index in the patch. In the patch dump
  it is at offset 20; in the `.prst` file it is at 0x3C (the dump is the
  file shifted by 0x28).
- **The style names** come back in the pedal's state dump at connect, as
  records of type `0x000a`, one per style. Each record holds an index and
  the name in ASCII. Indexes 1-11 are the factory styles; 12-19 are
  User1-User8.

So the database needs a pedal-wide table of the 8 user style names, as
well as the style index in each patch. Both can be read back, so both can
be audited.

Not found in any repo: the command that **renames** a user style. That is
a Stage 2 capture from Valeton's editor.

gp200-studio calls these "drum style-group names". That looks like a
misreading, given the developer's screenshot.

## Decision

2026-12-20, developer: **start fresh.** There is a lot of feasibility and
technical investigation to do before this project would be ready to
contribute anywhere. The developer wrote to VLTN's maintainer
([discussion 154](https://github.com/grzmol/VLTN-Tone-Studio/discussions/154)).

If VLTN wants to collaborate later, the two projects can't be combined
with a git merge, because their stacks are different. Joining them would
mean porting this project's database design and audit into VLTN's
TypeScript code. Both are GPL-3.0, so the licences allow it.

## Open questions

- What is the command that renames a user style on the GP-200? Capture it
  from Valeton's editor. **Low priority.**
- ~~Does the GP-50 have styles?~~ Resolved 2026-12-20: no. The developer
  found none on the GP-50 or in Valeton Suite on their phone. Styles are
  GP-200 only and don't affect the sound. Their only use is filtering the
  patch list in Valeton's GP-200 editor (default: all). The developer could
  imagine renaming user styles to "Set 1", "Set 2" and so on, but calls the
  feature unimportant. The database still carries the style index and the
  user style names, since they cost little and can be audited, but there's
  no early work on them.
- Do VLTN backups include IR/SnapTone files and global settings? Read
  `app/src/main/ipc/` and `host/web/` for backups.
- Can a pedal report anything about an IR or SnapTone besides its name
  (size, checksum)? If so, an audit could verify more than names.
  Check drewmerc302's `re/` notes and VLTN's SnapTone and User IR code.
- The GP-50 NAM format: drewmerc302 says A1 only; VLTN says it converts A1
  and A2 to SnapTone, and NamtoClo uploads to GP-5/50. These may agree,
  since conversion happens before upload. Check before relying on either.
- Do the published GP-200 and GP-50 upload protocols work on our firmware
  (GP-200 1.8.0, GP-50 1.1.0)? This is Stage 2, verified on hardware.

## For the next survey (about 2027-01-09)

Leads to look at in the monthly survey, which serves this project and the
Patch Manager. Not researched yet.

- **Stratum Audio** (from the developer, 2026-12-24):
  https://github.com/StratumAudio/stratumaudio.github.io and
  https://stratumaudio.github.io/index.html. As the developer describes it: a
  GP-5 editor, and three custom firmwares for the GP-5, each for a different
  instrument; patches made for that firmware need that editor. **Licence
  unclear to the developer: check it first**, and copy no code unless it is
  GPL-3.0-compatible. The GP-5 and firmware are both out of scope for us, so
  the interest is in what can be learned.
- **GitHub topic lists** (from the developer, 2026-12-24):
  https://github.com/topics/valeton and https://github.com/topics/valeton-gp5.
  They seem to list several open-source projects; check them for ones we don't
  know, at every survey.
- **The GP-200's NAM slots, firmware 1.9** (developer, 2026-12-31: wait for now; journal Q30). Has anyone
  published the messages that load NAM Slot 1-10 on Valeton's own firmware (not the 32 slots of modified
  firmware)? Also: reports on updating to 1.9.3, and whether patches, IRs and SnapTones survive it.

## Sources

GitHub repos linked in the table above;
[phash issue #93](https://github.com/phash/gp200editor/issues/93);
[VLTN docs/DEVICES.md, ROADMAP.md, CONTRIBUTING.md](https://github.com/grzmol/VLTN-Tone-Studio/tree/develop/docs);
[TONE3000 Valeton NAM guide](https://www.tone3000.com/blog/tone3000-valeton-nam-guide).
