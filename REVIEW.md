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

If anything goes wrong, press **Save log only** (Help page, "Reporting a problem") and keep the file.

**Goal:** know whether an IR and a NAM loaded by our tool sound right, stay
on the pedal, and can be loaded from Edge. **Passes if** 1 and 2 hold on
both pedals, 3 to 5 have no errors, and 6 leaves you no questions.

What Claude loaded, all from the same IR and NAM you used today:

| | GP-50 | GP-200 |
|---|---|---|
| **Yours**, by Valeton's software | User IR 3, SnapTone 53 | User IR 1, SnapTone 3 |
| **Our conversion** | User IR 5, SnapTone 55 | User IR 5, SnapTone 4 |
| **Valeton's conversion, sent by us** | SnapTone 56 | SnapTone 5 |
| Ours again, by the app's own steps | User IR 6, SnapTone 57 | User IR 6, DST SnapTone 1 |

1. **Checks: the files survive being switched off.** Turn each pedal off and
   on. The places above should still show their names.
2. **Closed, Dec 26:** the developer has no reference for "right"; if a file makes sound, it works. **Checks: they sound right.** Pick a patch, play, and switch only the IR or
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
4. **Passed on both pedals, Dec 25.** Checks: the app notices every change.
   Reload the page first. Do this on each pedal, after the
   listening test:
   1. Connect. Everything the app didn't load is marked New. Press "Ignore …
      new files", or add the file of one with "Sort out…".
   2. In Valeton's software, delete the IR this app loaded (GP-50 User IR 1,
      GP-200 User IR 2), delete a file it didn't load, and load one new file into
      an empty place. Close that software.
   3. Press Check for changes. It should say "2 deleted" and "1 new", and mark
      those three places.
   4. Press "Sort out…" on each: load the app's own IR again, remove the other
      from the record, and add or ignore the new one. Nothing should stay marked.
5. **Passed, Dec 25, except step 5 (skipped).** Checks: backups work with Edge's real folder window. (The rest of
   backing up and restoring was tested on Dec 24 without you; see the journal.)
   1. On the Backup page, choose a second folder. A zip should appear in it.
   2. Load any file onto a pedal. The folder should still hold one zip for
      today, with a newer time in its name.
   3. On the Home page, press "Use another folder…", choose a new empty folder,
      then "Restore a backup…" and that zip. The pedals' pages should look as
      before. Afterwards, go back to your own folder the same way.
   4. Close Edge, open the app again. It may ask to use the folders again: say
      yes. Home shouldn't say that no backups are being made.
   5. If your backup folder is on a USB drive: unplug it, load a file, and see
      that the app says the backup failed. Plug it in and load another: no
      message.
6. **Looked right, Dec 26.** Checks: the help and the first steps are clear.
   1. Open <http://127.0.0.1:8010/?fake> (pretend pedals, and nothing of yours is
      touched). Press "Choose a folder…" (it takes a pretend one, with no window), then
      "Start new here". It should ask for a backup
      folder next.
   2. Press "Continue without backups". Home, and the GP-50's page once it's connected,
      should warn that no backups are being made, until you choose a folder there.
   3. In Help, press "Report a problem". A log file should be saved, and GitHub's form
      should open in a new tab. Close that tab without pressing Create.
   4. Read in Help: "Quick start", "Backups" and "Reporting a problem". From Dec 25:
      "What the app keeps", "Using Valeton's software too" and "After a reset".

7. **Checks: the published app installs, and works with no connection.** (**Passed, Dec 26**: installing, and working offline. Step 3 was seen on the tablet.) It's at a new
   address, so it asks for the folders again; you can choose your usual ones.
   1. Close the app's other windows. In Edge, open
      <https://donpark2000.github.io/GP-200-GP-50-IR-NAM-Manager/> and press the install icon at the
      right end of the address bar. It should open in its own window, with a speaker as
      its icon.
   2. There, choose the folders, connect a pedal and load an IR.
   3. Open the same address in an Edge tab too. The tab should say that the app is
      already open. Close the installed app: the tab should carry on by itself.
   4. Close everything, turn Wi-Fi off, and open the app from the Start menu. It should open
      and still load a NAM.
8. **Checks: the app on your tablet, in Chrome, over Bluetooth.** (Dec 26: connects by USB cable, not over Bluetooth, on the tablet or the PC. On hold until the app has its own Bluetooth connection.) Open the same address there.
   1. It should offer "Choose a folder…". If it says the browser can't run the app, stop:
      note what it says and Chrome's version.
   2. Connect the pedal to the tablet by Bluetooth, with no other app using it.
      Then press "Connect GP-50" and allow MIDI.
   3. If it's found, load an IR first, then a NAM. The NAM will take longer than on the PC.
   4. Whatever happens, press "Save log only" in Help and keep the file.

## Choices to confirm

1. **NAM converter.** (Taken as settled on Dec 24 after the listening test:
   keep it.) *You'll see:* NAMs load straight from the app. *The
   choice:* gp200-studio's converter, with credit. *Why:* on Dec 22 you and I
   ruled out two converters that follow Valeton's own method; this
   one is its author's own, and is GPL-3.0 like us. *Alternative:*
   write our own (a lot of work), or leave NAMs to Valeton's software.
2. **Write rules.** (Confirmed Dec 25: load only, and into any place Valeton's
   software allows, so the GP-50's SnapTones 1-50 too.) *You'll see:* nothing is sent until you press Load, in a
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
4. **Two pedals of one model.** (Settled, Dec 26: one at a time, with a warning if both are connected.) *You'll see:* a list to pick from, once you
   use "I have another…". *The choice:* the app picks the record that
   fits best. *Why:* the pedals give nothing that identifies them.
   *Alternative:* always ask.
5. **Same name twice.** (Settled, Dec 26: a warning, with a button that offers a free name.) *You'll see:* a warning, not a refusal. *Why:* names
   are all the pedal reports, so two alike can't be told apart later.
   *Alternative:* refuse.
6. **Plain JavaScript, no build step**, like the Patch Manager.
   *Alternative:* none proposed.
7. **Backups after every change.** (Settled, Dec 26: keep.) *You'll see:* "Backing up" for a moment at
   the end of a load. *The choice:* not only loads but every change (a rename,
   "Sort out…", a deleted file) updates the day's backup. *Why:* one simple
   rule, and it takes a fraction of a second. *Alternative:* only after loads.
8. **The "i" buttons.** (Settled, Dec 26: keep.) *You'll see:* one beside "Check for changes" and one in
   each table's File heading, which explains "Not loaded by this app" and
   "Before: …". *The choice:* none on the Backup page, because its text already
   says how backups work. *Alternative:* shorten that text and put it behind an
   "i".
9. **Settled, Dec 25: it stays.** Help says "Your files aren't sent anywhere except to your pedal." True
   today. *Why it's here:* it would tie your hands on whether the app may use
   other sites (still open, Q15). *Alternative:* leave the sentence out.
10. **Names.** Settled, Dec 25: the app is "IR & NAM Manager", and suggests folders
   called "IR & NAM Manager" and "IR & NAM Manager backups".

## Not done

- A real unplugged drive: a missing backup folder was tried in the browser's
  own storage only (test 5, step 5).
- Loading several new files at once. "Load again" does handle several.
