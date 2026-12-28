# GP-200 & GP-50 IR & NAM Manager

Loads IR and NAM files onto the Valeton GP-200 and GP-50 over USB, and keeps
a record of which file is where.

**Why:** the pedals can't send an IR or a NAM (SnapTone) back to the computer.
After a reset, or with a replacement pedal, they're gone unless you kept every
file and remember where each one was. This app keeps the files and the record,
so everything can be loaded again.

**The app:** <https://donpark2000.github.io/GP-200-GP-50-IR-NAM-Manager/>

**Version 1.0.0.** It works on the developer's own two pedals (a GP-50 on
firmware 1.1.0 and a GP-200 on firmware 1.8.0). Nothing has been tested on other
firmware. Other models aren't supported, and the app refuses a GP-200LT or GP-200JR.
Use it at your own risk.

## What it does

- **Loads** a WAV as a user IR, or a NAM as a SnapTone (converted in the
  browser), and checks afterwards that the pedal took it and that nothing else
  changed.
- **Keeps** a copy of each file and what's in each place, for each pedal, as
  ordinary files in a folder you choose.
- **Points out** places that no longer hold what the app loaded, and can load
  them again, one by one or all at once.
- **Backs up** its folder after every change, and restores a backup.

It doesn't edit patches, or write anything else to the pedal. To back up
patches, see the
[GP-200 & GP-50 Patch Manager](https://github.com/donpark2000/GP-200-GP-50-Patch-Manager).

## Try it

It needs a browser that supports Web MIDI and can save files in a folder you
choose, for example Edge or Chrome on a computer, and a USB cable: it can't
connect over Bluetooth. On an Android tablet with Chrome, connecting a GP-50 by
USB has worked; loading files there hasn't been tested. Open the address above;
installing it as an app is optional.

To run it from this folder instead (nothing to build; the small server needs Node
20.12 or later):

```
node serve.js
```

Then open <http://localhost:8010>, or <http://localhost:8010/?fake> to try it
with pretend pedals. The app's Help page has the rest.

To try it as it will be published, installable and working offline:
`node tools/make-site.js <new folder>`, then `node serve.js 8011 <that folder>`.

Tests: `npm test` (Node 20.12 or later; no packages, no pedal needed).

## Do you maintain a patch editor?

Then please consider adding this to it. Keeping the user's IRs and NAMs, and
what is where, fits well beside patch editing, and a user would rather have it
in the editor they already use. The code is made to be taken:

- `src/core` has no screens and no dependencies, and runs in a browser or Node.
  The pedals are reached through Web MIDI's own `input` and `output` objects,
  or anything that behaves like them.
- `src/dev` has pretend pedals that answer byte for byte like our real ones, so
  you can test without one.
- It's GPL-3.0, so it can go into another GPL-3.0 project with its credits kept.

```js
import { convertIr } from "./src/core/ir-convert.js";
import { Logger } from "./src/core/log.js";
import { PEDALS, readNames } from "./src/core/name-check.js";
import { upload } from "./src/core/uploader.js";

const midi = await navigator.requestMIDIAccess({ sysex: true });
const portOf = (ports) => [...ports.values()].find((p) => PEDALS["GP-50"].isPort(p.name));
const pedal = { input: portOf(midi.inputs), output: portOf(midi.outputs), log: new Logger() };

const before = await readNames("GP-50", pedal); // which places are filled, and their names
const { data } = convertIr("GP-50", wavBytes); // a Uint8Array with the WAV file
const result = await upload("GP-50", { kind: "ir", number: 3, name: "My cab", data }, before, pedal);
if (!result.ok) console.log(result.problem);
```

| To | Use |
|---|---|
| read the names on a pedal | `readNames` in `name-check.js` |
| convert | `convertIr` in `ir-convert.js`; `convertNam` in `nam-convert.js` (up to a minute, so run it in a worker) |
| load a file and check it | `upload` in `uploader.js` |
| keep the files and records | `Store` in `store.js`, `record.js`; the format is in [`DESIGN.md`](DESIGN.md), "Storage layout" |
| do it all in one step | `loadFile` in `loader.js` |
| back up and restore | `backup.js` |

If something is in the way of using it, open an issue. Ideas and fixes are
welcome too.

## More

- [`DESIGN.md`](DESIGN.md): the goal and the decisions.
- [`DEV_JOURNAL.md`](DEV_JOURNAL.md): running notes: what was tried and found.
- [`SURVEY.md`](SURVEY.md): other software for these pedals, December 2026.

## Credits

- The NAM converter is from Kabir S. Tamari's
  [gp200-studio](https://github.com/kabir0st/gp200-studio) (GPL-3.0). See
  [`src/vendor/NOTICE.md`](src/vendor/NOTICE.md).
- How the pedals take IRs and SnapTones was learned from
  [VLTN Tone Studio](https://github.com/grzmol/VLTN-Tone-Studio) and
  gp200-studio (both GPL-3.0), then confirmed on our own pedals.

Licence: [GPL-3.0](LICENSE). This is an independent project, not made,
endorsed or supported by Valeton. "Valeton", "GP-200" and "GP-50" are used only
to say which pedals it works with.
