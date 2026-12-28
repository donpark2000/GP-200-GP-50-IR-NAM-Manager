// The Help page and the texts behind the "i" buttons. Words between ** are
// names of things on this app's screens; tests/help.test.js checks that they
// exist there. Words between __ are only stressed.

import { IR_RATE, IR_SAMPLES } from "../core/ir-convert.js";
import { NAME_MAX } from "../core/pedal-names.js";

const ms = (model) => Math.round(IR_SAMPLES[model] / IR_RATE * 1000);

/** What one thing on the screen is: title, then paragraphs. */
export const INFO = {
  file: ["The File column", [
    "The file on record for that place: one this app loaded, or one you added.",
    "**Not loaded by this app** means Valeton's software, or another program, put it there, so the app only knows its name. If you have the original file, press **Add its file…**: the app can then load it again if the pedal ever loses it.",
    "**Before:** is the file that was there earlier. Press it to see them all.",
  ]],
  check: ["Check for changes", [
    "Reads the pedal's list again, and points out every difference from the app's record: files that are new, changed or deleted. Use it after making changes with Valeton's software. Press **Sort out…** beside a file to say what to do about it.",
    "The pedal only tells the app the names. A different file with the same name can't be noticed.",
  ]],
};

/** The Help page: [heading, paragraphs]; a list inside is a numbered list, and
 * { button } one of the page's own buttons (app.js). */
export const HELP = [
  ["Quick start", [[
    "When the app asks, pick an empty folder or create a new one. It will hold copies of all the IR and NAM files you load onto your pedals, and the record of which file is where.",
    "Then choose a folder for backups. You do this once. You can continue without one, but then nothing is backed up.",
    "Connect the pedal with a USB cable, turn it on, and press **Connect GP-50** or **Connect GP-200** on the **Home** page. If the browser asks about MIDI devices, allow it.",
    "Open the pedal's page with its button at the top. It lists every place for your own IRs and NAMs, and on the GP-50 the factory SnapTones too (1 to 50). Files already on the pedal are marked New: press the button that ignores them all, or press **Sort out…** beside one to add its file.",
    "Press **Load…** beside an empty place, or **Replace…** beside a filled one. Then press **Add a file…**, choose the file, and check the name.",
    "Press **Load onto the GP-50** (or GP-200). An IR takes seconds, a NAM about a minute.",
  ]]],
  ["What the app keeps", [
    "The pedals can't send an IR or a NAM back to the computer. So the app keeps a copy of every file you load, and a record of which file is in which place on which pedal. If a pedal is reset, or you replace it, you can load those files again. For files loaded by other software, it only has the names, unless you add the files.",
    "It's all in the folder you chose, as ordinary files. Please don't rename or change them there. Your files aren't sent anywhere except to your pedal.",
  ]],
  ["IRs, NAMs and SnapTones", [
    `An IR is a WAV file with the sound of a speaker cabinet. The pedals keep only its start: ${ms("GP-50")} ms on the GP-50, ${ms("GP-200")} ms on the GP-200.`,
    "A NAM is a file with the sound of an amp or a pedal. The pedals can't use one directly, so it's converted first. Valeton calls the result a SnapTone.",
    "On the GP-50, turning on a SnapTone turns off AMP and CAB. A NAM made without a cabinet will sound harsh there. On the GP-200, a SnapTone plays in AMP or DST, and you can use a CAB with it.",
    "On the GP-200, a NAM may be louder than the same one loaded with Valeton's software. Turn it down in the patch.",
  ]],
  ["Names", [
    `The name on the pedal can be different from the file's name. It can have ${NAME_MAX["GP-50"]} characters on the GP-50 and ${NAME_MAX["GP-200"]} on the GP-200: plain letters, digits and signs.`,
    "Give each file its own name. The name is all the pedal tells the app, so two files with the same name can't be told apart.",
  ]],
  ["Two pedals of the same model", [
    "The app can't tell two GP-50s, or two GP-200s, apart: nothing the pedals report says which is which. So connect one at a time. If both are connected, the app asks you to unplug one. A GP-50 and a GP-200 together are fine.",
    "Each can have its own record. The first time you connect the second one, open its page and press **I have another GP-50…** (or GP-200) at the bottom, then name it. From then on, the app picks the record that fits the names on the pedal best. That can be wrong, for example after a reset, so check the name at the top of the page. If it's the other pedal, choose it in the list there.",
  ]],
  ["Using Valeton's software too", [
    "You can, but not at the same time. Use it to delete or rename something on the pedal, for example. Afterwards, come back here and press **Check for changes**. The app points out every difference between the pedal and its record. Press **Sort out…** beside each one:",
    "__New:__ add its file, so the app can load it again if the pedal ever loses it, or ignore it. The first time you connect a pedal, everything already on it is new.",
    "__Changed:__ load the file on record again, add the new one's file instead, or ignore it.",
    "__Deleted:__ load it again, remove it from the record, or ignore it. The app can only load files it has.",
  ]],
  ["After a reset", [
    "Connect the pedal and open its page. Everything that was on it is marked Deleted. If the app has several of the files, one button there loads them all again. For a single file, press **Sort out…** beside it.",
    "Only files loaded by this app, or added to it with **Add its file…**, can be loaded again.",
  ]],
  ["Backups", [
    "The app backs up your files and records after every change, but only once you've chosen a folder for the backups: when the app first asks, or later on the **Backup** page. Until then, nothing is backed up: if your data folder is lost or damaged, the app can't load your files back onto a pedal.",
    "Another drive, or a folder that's copied online such as OneDrive, is safest.",
    "To restore one, or to move to another computer, make a new, empty folder. On the **Home** page, press **Use another folder…** and choose it. (On a new computer, press **Choose a folder…**.) Then press **Restore a backup…** and choose the newest zip file. The folder you used before isn't changed.",
  ]],
  ["When something goes wrong", [
    "__The pedal isn't found:__ check that it's on, close Valeton's software, try another USB cable (some only charge), and connect again. Bluetooth doesn't work with this app.",
    "__The browser blocked MIDI:__ press the icon at the left end of the address bar, allow MIDI devices, and reload the page.",
    "__Loading stopped:__ the message says why. If the pedal was disconnected, connect it again on the **Home** page. Then load the file again.",
    "__A backup failed:__ if the folder is on a drive that's unplugged, plug it in. The app tries again after your next change, or when you press **Try again** on the **Backup** page.",
    "__A file is refused:__ the message says why. NAMs of the kinds A1 and A2 work, and WAV files of 16, 24 or 32 bits. A WAV longer than 10 seconds isn't an IR.",
    "__Something else:__ please report it, as below.",
  ]],
  ["Reporting a problem", [
    "Problems and questions go to the project's GitHub page, as an “issue”. You need a free GitHub account, and issues are public: anyone can read them.",
    [
      "Press **Report a problem**, below, before you close or reload the page, because that clears the log. The app saves a log file (usually in your Downloads folder) and opens GitHub's form in a new tab, with the app's version and your browser filled in.",
      "Say what you were doing and what happened. Drag the log file into the text box, check what it shows, then press Create.",
    ],
    "The log shows what the app did, your browser, the pedal's MIDI ports, and the names of your files, folders and pedals. Your IRs and NAMs themselves aren't in it. The app never sends it anywhere. **Save log only** saves the file without opening GitHub.",
    { button: "report" },
  ]],
  ["Installing it as an app", [
    "You don't have to: it works in a browser tab too. To install it in Edge or Chrome, press the install icon at the right end of the address bar, or choose Install in the browser's menu. It then has its own window and icon.",
    "Once you've opened it, it also works without an internet connection. It updates itself when you open it online. If a window of the app was still open, close them all and open it again.",
    "Use one window or tab at a time. A second one waits until you close the first.",
  ]],
  ["Browsers and pedals", [
    "The app works in any browser that supports Web MIDI and can save files in a folder you choose, for example Edge and Chrome on a computer. If yours can't, the app says so as soon as it opens.",
    "On an Android tablet with Chrome, connecting a GP-50 with a USB cable has worked. Loading files from a tablet hasn't been tested.",
    "It's for the GP-50 and GP-200, and was tested on a GP-50 with firmware 1.1.0 and a GP-200 with firmware 1.8.0. The GP-200LT and GP-200JR aren't supported: the app says so when you connect one, and loads nothing.",
    "__Upload from mobile__, in the window where you choose a file or folder, is a button Edge adds for every website. You can ignore it.",
  ]],
  ["About", [
    "This app isn't made or supported by Valeton. It's free software under the GPL-3.0 licence. NAMs are converted with code from gp200-studio by kabir0st, also GPL-3.0.",
  ]],
];

/** Text with ** and __ marks as pieces: [{ text, kind: "" | "label" | "strong" }] */
export const pieces = (text) => text.split(/(\*\*.+?\*\*|__.+?__)/).filter(Boolean).map((t) => (
  t.startsWith("**") ? { text: t.slice(2, -2), kind: "label" } : t.startsWith("__") ? { text: t.slice(2, -2), kind: "strong" } : { text: t, kind: "" }));
