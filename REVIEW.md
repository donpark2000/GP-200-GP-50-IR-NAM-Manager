# Review: uploads and the first app

2026-12-23. Uploading works on both pedals as far as Claude can check. This
file is what needs your ears, hands and decisions. Answer by number.

## Start the app

In a terminal:

```powershell
cd "C:\Users\dpark\Documents\SW-Projects\Valeton-Pedal-Support\GP-200-GP-50-IR-NAM-Manager"
```

```powershell
npm run serve
```

Then open <http://localhost:8010> in Edge, and press the pedal's Connect button. To try it with no pedal, open
<http://localhost:8010/?fake>.

## Tests

If anything goes wrong, press **Save log** (bottom right) and keep the file.

**Goal:** know whether an IR and a NAM loaded by our tool sound right, stay
on the pedal, and can be loaded from Edge. **Passes if** 1 and 2 hold on
both pedals and 3 to 5 have no errors.

What Claude loaded, all from the same IR and NAM you used today:

| | GP-50 | GP-200 |
|---|---|---|
| **Yours**, by Valeton's software | User IR 3, SnapTone 53 | User IR 1, SnapTone 3 |
| **Our conversion** | User IR 5, SnapTone 55 | User IR 5, SnapTone 4 |
| **Valeton's conversion, sent by us** | SnapTone 56 | SnapTone 5 |
| Ours again, by the app's own steps | User IR 6, SnapTone 57 | User IR 6, DST SnapTone 1 |

1. **Checks: the files survive being switched off.** Turn each pedal off and
   on. The places above should still show their names.
2. **Checks: they sound right.** Pick a patch, play, and switch only the IR or
   SnapTone between places:
   - IR: yours against ours. They should sound the same.
   - NAM: yours against "Valeton's conversion, sent by us". Same means sending
     works.
   - NAM: yours against our conversion. This one may differ, and ours may be
     louder. Is it as good, better or worse?
   - GP-50: turning on the SnapTone (NS) turns AMP and CAB off. So compare
     the IRs with NS off and any amp on, and the NAMs with NS alone. Without
     a cab they sound harsh; compare them with each other. The GP-200 can
     use both at once.
3. **Checks: Edge can load a file.** Start the app, choose a new empty folder
   when asked, and connect each pedal. Edge may ask about MIDI: allow it. Load an IR,
   then a NAM, into empty places on each pedal. A NAM takes about a minute.
4. **Checks: the app notices changes.** Delete or replace one of those with
   Valeton's software, close that software, and press Check for changes. The place
   should stand out, and "Sort out…" should put yours back.
5. **Checks: backups.** On the Backup page, choose a second folder. Then
   restore: "Use another folder…" on the Home page, choose a new empty folder, "Restore a
   backup…".

## Choices to confirm

1. **NAM converter.** (Taken as settled on Dec 24 after the listening test:
   keep it.) *You'll see:* NAMs load straight from the app. *The
   choice:* gp200-studio's converter, with credit. *Why:* on Dec 22 you and I
   ruled out two converters because they're rebuilt from Valeton's code; this
   one is its author's own method, and is GPL-3.0 like us. *Alternative:*
   write our own (a lot of work), or leave NAMs to Valeton's software.
2. **Write rules.** *You'll see:* nothing is sent until you press Load, in a
   window showing the file, the place and what it replaces. *The choice:* the
   app can only load an IR or a SnapTone into a user place; it re-reads the
   pedal just before, stops if the place has changed, and checks every place
   after. No delete, no rename. *Why:* the rules said uploads need agreed
   rules first; these are the ones used today. *Alternative:* add delete and
   rename. Both are published for the GP-50. For the GP-200 only rename is,
   and its author hadn't tried it.
3. **History.** *You'll see:* "Before: …" under a file; press it for the full
   list. *The choice:* every earlier file is kept, and a file that only
   history uses can be deleted after a warning. *Why:* your idea, so "what was
   there before?" can be answered. *Alternative:* keep only the last one.
4. **Two pedals of one model.** *You'll see:* a list to pick from, once you
   use "I have another…". *The choice:* the app picks the record that
   fits best. *Why:* the pedals give nothing that identifies them.
   *Alternative:* always ask.
5. **Same name twice.** *You'll see:* a warning, not a refusal. *Why:* names
   are all the pedal reports, so two alike can't be told apart later.
   *Alternative:* refuse.
6. **Plain JavaScript, no build step**, like the Patch Manager.
   *Alternative:* none proposed.
7. **Names.** The app is called "IR & NAM Manager" and suggests a folder
   called "Valeton Tracker". Both are placeholders for you to change.

## Not done

- Installing as an app (PWA) and GitHub Pages: needs the repo public, and
  your OK.
- A backup folder that has gone missing (unplugged drive) is reported in
  tests, not tried for real.
- Loading several new files at once. "Load again" does handle several.
