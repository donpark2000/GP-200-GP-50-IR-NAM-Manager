// The app's screens: a page per pedal, the library, backups and help.
//
// ?fake     fake pedals, and a folder in the browser's own storage
// ?private  real pedals, with that same private folder (for development)

import { backUp, backupFolderProblem, hasData, KEEP_DAYS, needsBackup, restore } from "../core/backup.js";
import { kindOfFile, loadFile, toLoadAgain } from "../core/loader.js";
import { Logger } from "../core/log.js";
import { isDst, placeLabel, placeNumber, readNames } from "../core/name-check.js";
import { readNam } from "../core/nam-read.js";
import { freeName, NAME_MAX, nameFromFile, nameProblem } from "../core/pedal-names.js";
import { bestRecord, compare, newRecord, PROBLEMS, withEntry, withIdentity, withIgnored, withNew, withTheirs } from "../core/record.js";
import { browserSummary, issueUrl } from "../core/report.js";
import { isEmpty, Store } from "../core/store.js";
import { asksForBackupFolder, backupNotice } from "./backup-notice.js";
import { convert } from "./convert.js";
import { $, button, el, plural, when } from "./dom.js";
import { chooseFolder, permission, remember, remembered } from "./folders.js";
import { HELP, INFO, pieces } from "./help.js";
import { startOffline } from "./offline.js";
import { onlyWindow } from "./one-window.js";
import { Pedals } from "./pedals.js";
import { BUILD, VERSION } from "../version.js";

const MODELS = ["GP-50", "GP-200"];
const KIND_NAME = { ir: "IR", snapTone: "NAM" };
const params = new URLSearchParams(location.search);
const fake = params.has("fake");
const privateFolder = fake || params.has("private");
/** What a folder is remembered as; the development modes keep theirs apart. */
const as = (which) => (privateFolder ? `${fake ? "fake" : "private"} ${which}` : which);

/** Why this browser can't run the app, or null. Said as soon as it opens, not when a pedal is connected. */
const unsupported = fake ? null
  : !navigator.requestMIDIAccess ? "It has no Web MIDI, so it can't reach the pedals. Use, for example, Edge or Chrome on a computer."
  : !privateFolder && !window.showDirectoryPicker ? "It can't save files in a folder you choose. Use, for example, Edge or Chrome on a computer." : null;

const log = new Logger();
log.debugEnabled = true;
const state = {
  store: null, waiting: null, // `waiting`: the remembered data folder, needing a click
  backupDir: null, backupProblem: null,
  tab: "Home", busy: false,
  elsewhere: false, // the app is open in another window, which has the folder
  reads: {}, slots: {}, // by model: the read made on connecting (none: not connected), the record in use
  noted: {}, // by model: the record before and after new files were noted in it
};
const pedals = new Pedals({ log, fake, onChange: (changed) => { portsChanged(changed).catch(fail); } });

// ---------------------------------------------------------------- helpers

function say(text, bad = false) {
  $("#message").textContent = text;
  $("#message").className = bad ? "problem" : "";
}

function fail(e) {
  log.error(`${e.name}: ${e.message}${e.stack ? `\n${e.stack}` : ""}`);
  say(e.message, true);
}

/** One job at a time; the page's buttons are off meanwhile. */
async function busy(text, job) {
  if (state.busy) return;
  state.busy = true;
  say(text);
  render();
  try {
    const done = await job();
    say(done ?? "");
  } catch (e) {
    fail(e);
  } finally {
    state.busy = false;
    render();
  }
}

const act = (text, onclick, props = {}) => button(text, onclick, { disabled: state.busy, ...props });
const slotOf = (model) => state.slots[model] ?? null;
const formatted = (tag, text) => el(tag, {}, ...pieces(text).map((p) => (p.kind ? el("strong", { textContent: p.text }) : p.text)));
/** A small round button that says what one thing on the screen is. A click anywhere else, or Esc, closes the text (developer, 2026-12-24): the browser does that for a popover. */
const info = (which) => {
  const [title, paragraphs] = INFO[which];
  const text = el("div", { popover: "auto", className: "info-text" }, el("h3", { textContent: title }), ...paragraphs.map((p) => formatted("p", p)));
  const i = el("button", { type: "button", className: "info", textContent: "i", "aria-label": `What is this? ${title}`, popoverTargetElement: text });
  text.ontoggle = ({ newState }) => { // under its button, inside the window; it scrolls with the page
    if (newState !== "open") return;
    const at = i.getBoundingClientRect();
    const below = at.bottom + 6 + text.offsetHeight <= innerHeight || at.top < text.offsetHeight;
    text.style.left = `${scrollX + Math.max(12, Math.min(at.left, document.documentElement.clientWidth - text.offsetWidth - 12))}px`;
    text.style.top = `${scrollY + (below ? at.bottom + 6 : at.top - text.offsetHeight - 6)}px`;
  };
  return el("span", {}, i, text);
};
/** Only after its own Connect button; plugging one in does nothing (as in the Patch Manager; developer, 2026-12-24). */
const connected = (model) => Boolean(state.reads[model]);
/** Rows for the pedal's page; an unused record stands in until something is recorded. */
const rowsOf = (model) => compare(slotOf(model)?.record ?? newRecord(model, model), state.reads[model] ?? null);

async function changeRecord(model, change) {
  const slot = slotOf(model);
  state.slots[model] = await state.store.saveRecord(slot, change(slot?.record ?? newRecord(model, model)));
}

function pickFile(accept) {
  return new Promise((resolve) => {
    const input = el("input", { type: "file", accept });
    input.onchange = () => resolve([...input.files]);
    input.oncancel = () => resolve([]);
    input.click();
  });
}

/** Checks and saves a file for one kind of place. Throws, saying why and saving nothing, if it can't be used there. */
async function addToLibrary(file, wanted) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = kindOfFile(bytes);
  if (!kind) throw new Error(`“${file.name}” isn't a WAV or NAM file.`);
  if (kind !== wanted) throw new Error(`“${file.name}” is ${kind === "ir" ? "an IR" : "a NAM"}. This place takes ${wanted === "ir" ? "an IR" : "a NAM"}.`);
  try {
    if (kind === "ir") await convert("GP-200", "ir", bytes);
    else readNam(new TextDecoder().decode(bytes));
  } catch (e) {
    throw new Error(`“${file.name}” can't be added. ${e.message}`);
  }
  return state.store.addFile({ name: file.name, kind, bytes });
}

// ---------------------------------------------------------------- pedals

async function readPedal(model) {
  const read = await pedals.use(model, (ports) => readNames(model, { ...ports, log }));
  if (read.error) {
    delete state.reads[model];
    throw new Error(read.unsupported ? read.error : `The ${model} couldn't be read. ${read.error}`);
  }
  state.reads[model] = read;
  if (!state.store) return;
  const slots = state.store.recordsOf(model);
  const best = bestRecord(slots.map((s) => s.record), read);
  const current = slotOf(model);
  if (!current || !current.chosen) state.slots[model] = slots.find((s) => s.record === best) ?? null;
  await noteNew(model);
}

/** Remembers, by name, files the pedal has that aren't on record, so a later change to them is noticed too. */
async function noteNew(model) {
  const slot = slotOf(model);
  const before = slot?.record ?? newRecord(model, model);
  const after = withNew(before, state.reads[model], new Date().toISOString());
  if (after === before) return;
  await changeRecord(model, () => after);
  log.info(`${model}: new files noted in the record of “${after.name}”`);
  if (slot) state.noted[model] = { slot, before, after };
}

/** It turned out to be another pedal: its files don't belong in the record they were just noted in. */
async function undoNoted(model) {
  const { slot, before, after } = state.noted[model] ?? {};
  delete state.noted[model];
  if (slot && slot.record === after) await state.store.saveRecord(slot, before);
}

/** What the user should look at, in words: "1 new, 2 deleted", or "" if the pedal and the record agree. */
function changesText(model) {
  const rows = rowsOf(model);
  return PROBLEMS.map((p) => [rows.filter((r) => r.status === p).length, STATUS[p].toLowerCase()])
    .filter(([n]) => n).map(([n, word]) => `${n} ${word}`).join(", ");
}

/** Refused, in a window: a line at the edge of the page can be missed (developer, 2026-12-26: warn, and have one unplugged). */
function twoPedals(model) {
  log.error(`Two ${model}s are connected`);
  open(`Two ${model}s are connected`, el("p", { textContent: `The app can't tell them apart. Unplug one, then press “Connect ${model}” on the Home page.` }),
    actions(button("Close", close, { className: "main" })));
}

async function portsChanged(changed) {
  const gone = MODELS.filter((m) => connected(m) && changed.includes(m));
  for (const m of gone) delete state.reads[m];
  if (state.busy || !gone.length) return;
  const two = gone.find((m) => pedals.several(m));
  if (two) {
    say("");
    render();
    twoPedals(two);
    return;
  }
  say(`The ${gone.join(" and the ")} was unplugged or turned off. Connect it again on the Home page.`);
  render();
}

const connect = (model) => busy(`Reading the ${model}…`, async () => {
  await pedals.start();
  if (pedals.several(model)) return twoPedals(model);
  if (!pedals.connected().includes(model)) throw new Error(`No ${model} found. Connect it by USB and turn it on, then press “Connect ${model}” again.`);
  await readPedal(model);
  const changes = changesText(model);
  return backUpChanges(`${model} connected. ${changes ? `Changes: ${changes}. See` : "Its files are on"} the ${model} page, at the top.`);
});
const disconnect = (model) => { log.info(`Disconnect ${model}`); delete state.reads[model]; say(""); render(); };
const checkAgain = (model) => busy(`Reading the ${model}…`, async () => {
  await readPedal(model);
  return backUpChanges(`${model} checked. ${changesText(model) ? `Changes: ${changesText(model)}.` : "No changes."}`);
});
const connectButton = (model) => (connected(model)
  ? act(`Disconnect ${model}`, () => disconnect(model), { className: "stop" })
  : act(`Connect ${model}`, () => connect(model), { className: "go" }));

/** Said only when there's something to say; a place that's fine stays quiet. */
const STATUS = { new: "New", different: "Changed", missing: "Deleted", ignored: "Ignored", unexpected: "Can't tell" };

function placeRow(model, row) {
  const { pedal, entry, before, status } = row;
  const shown = pedal ? (pedal.state === "empty" ? "" : pedal.name) : entry?.name ?? "";
  const was = before.find((e) => e.state === "loaded" && !(e.file === entry?.file && e.name === entry?.name));
  const label = placeLabel(model, row);
  const problem = PROBLEMS.includes(status);
  let action = null;
  if (problem || status === "ignored") action = act("Sort out…", () => sortOut(model, row), { "aria-label": `Sort out ${label}` });
  else if (connected(model) && status !== "unexpected") action = act(status === "empty" ? "Load…" : "Replace…", () => loadDialog(model, row), { "aria-label": `Load ${label}` });
  const theirs = ["new", "other"].includes(status) || (entry?.state === "loaded" && !entry.file);
  const gone = theirs && entry && pedal && (status === "missing" || entry.name !== shown); // changed or deleted: what was there
  const file = gone ? [el("span", { className: "muted small", textContent: `Was “${entry.name}”, not loaded by this app` })] : theirs ? [el("span", { className: "muted small", textContent: "Not loaded by this app" }),
    status === "other" ? act("Add its file…", () => addTheirFile(model, row), { className: "quiet small", "aria-label": `Add the file for ${label}` }) : null]
    : status === "factory" ? [el("span", { className: "muted small", textContent: "Factory" })] : [entry?.state === "loaded" ? entry.fileName : ""];
  return el("tr", { className: problem ? "attention" : "" },
    el("td", { className: "c-n", textContent: placeNumber(model, row) }),
    el("td", { className: "c-pedal name", textContent: shown || (status === "empty" ? "–" : "") }),
    el("td", {}, ...file,
      was ? el("button", { type: "button", className: "quiet small", textContent: `Before: ${was.fileName ?? was.name}`, onclick: () => history(model, row) }) : null),
    el("td", { className: `c-status ${problem ? "warn" : "muted"}`, textContent: STATUS[status] ?? "" }),
    el("td", { className: "c-do" }, action));
}

function placeTable(model, title, rows) {
  const group = (text) => el("tr", { className: "group" }, el("th", { colSpan: 5, textContent: text }));
  const body = [];
  for (const r of rows) { // in number order, as Valeton's software shows them (developer, 2026-12-25)
    if (model === "GP-200" && r.kind === "snapTone" && r.number === 1) body.push(group("AMP"));
    if (isDst(model, r) && placeNumber(model, r) === 1) body.push(group("DST"));
    body.push(placeRow(model, r));
  }
  return el("table", {}, el("caption", { textContent: title }),
    el("thead", {}, el("tr", {}, el("th", { className: "c-n", textContent: "No." }), el("th", { className: "c-pedal", textContent: "On the pedal" }),
      el("th", {}, "File ", info("file")), el("th", { className: "c-status" }), el("th", { className: "c-do" }))),
    el("tbody", {}, ...body));
}

function pedalPage(model) {
  const slot = slotOf(model);
  const slots = state.store.recordsOf(model);
  const on = state.reads[model];
  const rows = rowsOf(model);
  const changed = changesText(model);
  const added = rows.filter((r) => r.status === "new");
  const again = on && slot ? toLoadAgain(rows, slot.record, state.store) : [];
  const text = on ? `Connected (${on.device}). ${changed ? `Changes: ${changed}.` : ""}`
    : "Not connected: this is what's on record. Connect it on the Home page.";
  const which = slots.length > 1 ? el("select", {
    disabled: state.busy, "aria-label": `Which ${model}`,
    onchange: (e) => busy("Saving…", async () => {
      await undoNoted(model);
      state.slots[model] = Object.assign(slots[e.target.value], { chosen: true });
      if (on) await noteNew(model);
      return backUpChanges();
    }),
  }, ...slots.map((s, i) => el("option", { value: i, textContent: s.record.name, selected: s === slot }))) : el("h2", { textContent: slot?.record.name ?? model });
  return [
    el("div", { className: "bar" }, which,
      el("span", { className: changed ? "warn" : "muted", textContent: text }), el("span", { className: "grow" }),
      again.length > 1 ? act(`Load ${again.length} files again…`, () => loadAgain(model, again)) : null,
      added.length > 1 ? act(`Ignore ${added.length} new files`, () => ignoreNew(model, added)) : null,
      on ? act("Check for changes", () => checkAgain(model)) : null,
      on ? info("check") : null),
    noticeLine(),
    el("div", { className: "columns" },
      placeTable(model, "User IRs", rows.filter((r) => r.kind === "ir")),
      placeTable(model, "SnapTones (NAM)", rows.filter((r) => r.kind === "snapTone"))),
    slot ? el("p", { className: "where muted" }, `This pedal is called “${slot.record.name}” in this app. `, act("Rename…", () => renamePedal(model), { className: "quiet" }),
      on ? act(`I have another ${model}…`, () => anotherPedal(model), { className: "quiet" }) : null) : null,
  ];
}

// ---------------------------------------------------------------- dialogs

const dialog = $("#dialog");
let locked = false; // while something is being sent
dialog.addEventListener("cancel", (e) => { if (locked) e.preventDefault(); });

function open(title, ...content) {
  dialog.replaceChildren(el("h2", { textContent: title }), ...content.filter(Boolean));
  if (!dialog.open) dialog.showModal();
}
const close = () => { dialog.close(); dialog.replaceChildren(); };
const actions = (...buttons) => el("div", { className: "actions" }, ...buttons);
/** Ordinary buttons, each with what it does beside it. A wide button holding the text didn't look like one (developer, 2026-12-24). */
const choices = (...list) => el("div", { className: "choices" }, ...list.filter(Boolean).flatMap(([text, detail, onclick, props = {}]) => [button(text, onclick, props), el("span", { textContent: detail })]));

/** A question with one text answer. */
function askText(title, label, value, okText, onOk) {
  const input = el("input", { type: "text", value, maxLength: 40 });
  const ok = async () => {
    const answer = input.value.trim();
    if (!answer) return;
    close();
    await busy("Saving…", async () => { await onOk(answer); return backUpChanges(); });
  };
  input.onkeydown = (e) => { if (e.key === "Enter") ok(); };
  open(title, el("label", { className: "field" }, el("span", { textContent: label }), input),
    actions(button("Cancel", close), button(okText, ok, { className: "main" })));
  input.select();
}

const renamePedal = (model) => askText(`Rename this ${model}`, "Name in this app", slotOf(model).record.name, "Rename",
  (name) => changeRecord(model, (r) => ({ ...r, name })));

const anotherPedal = (model) => askText(`Another ${model}`, "Name for the one that's connected now. It gets its own record.", `${model} no. ${state.store.recordsOf(model).length + 1}`, "Add",
  async (name) => {
    await undoNoted(model);
    state.slots[model] = Object.assign(await state.store.saveRecord(null, newRecord(model, name)), { chosen: true });
    await noteNew(model);
  });

function history(model, row) {
  const line = (e) => el("li", {}, e.state === "empty" ? "Empty" : `${e.fileName ?? "Unknown file"}, as “${e.name}”`, el("span", { className: "muted small", textContent: ` ${when(e.date)}` }));
  open(placeLabel(model, row), el("h3", { textContent: "Now" }), el("ul", { className: "plain" }, line(row.entry)),
    el("h3", { textContent: "Before" }), el("ul", { className: "plain" }, ...row.before.map(line)), actions(button("Close", close)));
}

/** Choose a file and a name, then load it: pressing Load is the user's go-ahead (W7). */
function loadDialog(model, row, start = {}) {
  const label = placeLabel(model, row);
  const read = state.reads[model];
  const files = () => state.store.library.files.filter((f) => f.kind === row.kind);
  let chosen = start.file ?? "";
  const select = el("select", { onchange: () => { chosen = select.value; suggest(); } });
  const name = el("input", { type: "text", maxLength: NAME_MAX[model], oninput: () => check() });
  const note = el("p", { className: "warn small" });
  const other = button("", () => { name.value = other.value; check(); }, { className: "small", hidden: true });
  const go = button(`Load onto the ${model}`, () => run(), { className: "main" });
  const fill = () => select.replaceChildren(el("option", { value: "", textContent: files().length ? "Choose…" : "None yet" }),
    ...files().map((f) => el("option", { value: f.id, textContent: f.name, selected: f.id === chosen })));
  const check = () => {
    const others = read.places.filter((p) => ["loaded", "factory"].includes(p.state) && p.kind === row.kind && p.number !== row.number);
    const same = others.filter((p) => p.name === name.value.trim());
    note.textContent = chosen ? nameProblem(model, name.value.trim()) ?? (same.length ? `${same.map((p) => placeLabel(model, p)).join(", ")} already has this name, so the two will look the same.` : "") : "";
    go.disabled = !chosen || !!nameProblem(model, name.value.trim());
    other.hidden = go.disabled || !same.length;
    other.value = freeName(model, name.value.trim(), others.map((p) => p.name));
    other.textContent = `Use “${other.value}”`;
  };
  const suggest = () => {
    if (chosen) name.value = start.name ?? nameFromFile(model, state.store.fileById(chosen).name);
    start = {};
    check();
  };
  const browse = async () => {
    const [file] = await pickFile(row.kind === "ir" ? ".wav" : ".nam");
    if (!file) return;
    try {
      const added = await addToLibrary(file, row.kind);
      chosen = added.id;
      fill();
      suggest();
    } catch (e) {
      log.error(e.message);
      note.textContent = e.message;
    }
  };
  const run = () => {
    const item = { kind: row.kind, number: row.number, name: name.value.trim(), file: chosen };
    runLoads(model, [{ item, expected: { state: row.pedal.state, name: row.pedal.name } }]);
  };
  open(`${label} on the ${model}`,
    el("dl", {}, el("dt", { textContent: "There now" }), el("dd", { className: "name", textContent: row.pedal.state === "empty" ? "Empty" : `${row.pedal.name} (will be replaced)` })),
    el("label", { className: "field" }, el("span", { textContent: row.kind === "ir" ? "IR file" : "NAM file" }), select),
    button("Add a file…", browse),
    el("label", { className: "field" }, el("span", { textContent: `Name on the pedal (up to ${NAME_MAX[model]} characters)` }), name),
    note, other, row.pedal.state === "factory" ? el("p", { className: "small", textContent: "This replaces a factory SnapTone. A factory reset brings it back, but also clears your own files from the pedal." }) : null,
    row.kind === "snapTone" ? el("p", { className: "muted small", textContent: "Converting a NAM takes about a minute." }) : null,
    actions(button("Cancel", close), go));
  fill();
  suggest();
}

function loadAgain(model, list) {
  open(`Load ${plural(list.length, "file")} again`,
    el("p", { textContent: `Puts these back on the ${model}, replacing what's in those places now.` }),
    el("ul", { className: "plain" }, ...list.map(({ item, expected }) => el("li", {},
      `${placeLabel(model, item)}: ${state.store.fileById(item.file).name}`,
      expected.state !== "empty" ? el("span", { className: "warn", textContent: ` replaces “${expected.name}”` }) : null))),
    actions(button("Cancel", close), button("Load", () => runLoads(model, list), { className: "main" })));
}

async function runLoads(model, list) {
  const stage = el("p");
  const bar = el("progress", { max: 1 });
  const problems = [];
  let done = 0;
  locked = true;
  state.busy = true;
  render();
  open(`Loading onto the ${model}`, stage, bar, el("p", { className: "muted small", textContent: "Leave the pedal connected and this page open." }));
  for (const { item, expected } of list) {
    const label = placeLabel(model, item);
    try {
      if (!slotOf(model)) await changeRecord(model, (r) => r);
      const { read, problem } = await pedals.use(model, (ports) => loadFile({
        store: state.store, slot: slotOf(model), item, expected, ports, log, convert,
        onStage: (what, f) => {
          stage.textContent = `${label}: ${what}${list.length > 1 ? ` (${done + problems.length + 1} of ${list.length})` : ""}`;
          if (f === null) bar.removeAttribute("value");
          else bar.value = f;
        },
      }));
      if (read) state.reads[model] = read;
      else delete state.reads[model];
      if (problem) problems.push(`${label}: ${problem}`);
      else done++;
      if (problem) break; // rule C10: stop and report
    } catch (e) {
      log.error(`${label}: ${e.message}`);
      problems.push(`${label}: ${e.message}`);
      break;
    }
  }
  stage.textContent = "Backing up";
  bar.removeAttribute("value");
  const backupProblem = await backUpChanges().then(() => null, (e) => e.message);
  locked = false;
  state.busy = false;
  const left = list.length - done - problems.length;
  if (problems.length) {
    open("Not finished", el("p", { textContent: `${done} of ${list.length} loaded.` }), ...[...problems, backupProblem].filter(Boolean).map((p) => el("p", { className: "problem", textContent: p })),
      left ? el("p", { textContent: `${plural(left, "file")} not tried.` }) : null, actions(button("Close", close, { className: "main" })));
    say("");
  } else {
    close();
    const text = list.length === 1 ? `Loaded “${list[0].item.name}” into ${placeLabel(model, list[0].item)}.` : `Loaded ${done} files.`;
    say(backupProblem ? `${text} ${backupProblem}` : text, !!backupProblem);
  }
  if (!connected(model) && pedals.connected().includes(model)) await checkAgain(model);
  render();
}

/** For a file other software loaded: the user gives us the original, so the app can load it again. Nothing is sent. */
function addTheirFile(model, row) {
  const { kind, number, pedal } = row;
  const note = el("p", { className: "problem small" });
  const choose = async () => {
    const [picked] = await pickFile(kind === "ir" ? ".wav" : ".nam");
    if (!picked) return;
    try {
      const added = await addToLibrary(picked, kind);
      close();
      await busy("Saving…", async () => {
        await changeRecord(model, (r) => withIdentity(r, kind, number, { file: added, name: pedal.name, date: new Date().toISOString() }));
        return backUpChanges(`File added for ${placeLabel(model, row)}.`);
      });
    } catch (e) {
      log.error(e.message);
      note.textContent = e.message;
    }
  };
  open(`Do you have the file for “${pedal.name}”?`,
    el("p", { textContent: `Add it, and the app can load it again if the ${model} ever loses it. This doesn't change the pedal.` }),
    note, actions(button("Cancel", close), button("Choose the file…", choose, { className: "main" })));
}

/** New files are left on the pedal and known by name: any later change to them is still pointed out. */
const ignoreNew = (model, rows) => busy("Saving…", async () => {
  const date = new Date().toISOString();
  await changeRecord(model, (r) => rows.reduce((rec, { kind, number, pedal }) => withTheirs(rec, kind, number, pedal.name, date), r));
  return backUpChanges();
});

/** The pedal and the record differ in one place: a deleted, new or changed file, each with its own choices (developer, 2026-12-25). */
function sortOut(model, row) {
  const { kind, number, pedal, entry, status } = row;
  const file = entry?.file ? state.store.fileById(entry.file) : null;
  const gone = status === "missing" || (status === "ignored" && pedal.state !== "loaded");
  const stays = pedal.state === "factory" ? `The factory SnapTone “${pedal.name}” stays.` : "The place stays empty.";
  const isNew = status === "new";
  const save = (change) => () => { close(); busy("Saving…", async () => { await changeRecord(model, change); return backUpChanges(); }); };
  const now = () => new Date().toISOString();
  const ignore = isNew || (!gone && !entry.file)
    ? ["Ignore", "It stays on the pedal, and the app remembers its name.", () => { close(); ignoreNew(model, [row]); }]
    : status !== "ignored" && entry.file ? ["Ignore", "It's pointed out again only if it changes again.", save((r) => withIgnored(r, kind, number, pedal))] : null;
  open(`${placeLabel(model, row)}: ${isNew ? "a new file" : gone ? "file deleted" : "file changed"}`,
    el("dl", {}, ...(isNew ? [] : [el("dt", { textContent: "On record" }), el("dd", { className: "name", textContent: `${entry.name} (${entry.fileName ?? "not loaded by this app"})` })]),
      el("dt", { textContent: "On the pedal" }), el("dd", { className: "name", textContent: pedal.state === "empty" ? "Empty" : `${pedal.name}${pedal.state === "factory" ? " (factory)" : ""}` })),
    choices(
      file ? ["Load it again…", gone ? "Puts the file back on the pedal." : `Replaces “${pedal.name}” with the file on record.`, () => loadDialog(model, row, { file: file.id, name: entry.name }), { className: "main" }] : null,
      gone ? null : ["Add its file…", `${isNew ? "Adds" : "Puts"} “${pedal.name}” on record${isNew ? "" : " instead"}. You choose the file, because the pedal can't send it.`, () => addTheirFile(model, row), file ? {} : { className: "main" }],
      gone ? ["Remove from record", file ? `${stays} The file stays on the Saved files page.` : stays, save((r) => withEntry(r, kind, number, { state: "empty", date: now() })), file ? {} : { className: "main" }] : null,
      ignore,
      ["Load another file…", gone ? file ? "Choose a different file for this place." : "The app doesn't have the deleted file. If you do, choose it here." : `Replaces “${pedal.name}”.`, () => loadDialog(model, row)]),
    actions(button("Cancel", close)));
}

// ---------------------------------------------------------------- library

function filesPage() {
  const files = state.store.library.files.toSorted((a, b) => a.name.localeCompare(b.name));
  const remove = (f, before) => open("Delete this file?", el("p", { className: "name", textContent: f.name }),
    before.length ? el("p", { textContent: "It was on a pedal before. That history keeps its name, but the file can't be put back." }) : null,
    actions(button("Cancel", close), button("Delete", () => { close(); busy("Deleting…", async () => { await state.store.deleteFile(f.id); return backUpChanges("Deleted."); }); }, { className: "main" })));
  return [
    el("div", { className: "bar" }, el("h2", { textContent: "Saved files" }), el("span", { className: "muted", textContent: "The app keeps a copy of every IR and NAM you load, so you can load it again." }),),
    files.length ? el("table", {}, el("thead", {}, el("tr", {}, el("th", { textContent: "File" }), el("th", { className: "c-kind", textContent: "Kind" }), el("th", { textContent: "Loaded on" }), el("th", { className: "c-do" }))),
      el("tbody", {}, ...files.map((f) => {
        const uses = state.store.usesOf(f.id);
        return el("tr", {}, el("td", { className: "name", textContent: f.name }), el("td", { className: "c-kind", textContent: KIND_NAME[f.kind] }),
          el("td", { textContent: uses.now.map((u) => `${u.record.name}, ${placeLabel(u.record.model, u)}`).join("; ") || "–" }),
          el("td", { className: "c-do" }, uses.now.length ? null : act("Delete…", () => remove(f, uses.before), { "aria-label": `Delete ${f.name}` })));
      }))) : el("p", { className: "muted", textContent: "None yet." }),
  ];
}

// ---------------------------------------------------------------- folders and backups

async function useBackupDir(dir) {
  const problem = await backupFolderProblem(state.store.dir, dir);
  if (problem) throw new Error(problem);
  state.backupDir = dir;
}

async function backUpNow() {
  try {
    const t = performance.now();
    const { name, files, bytes, notDeleted } = await backUp(state.store, state.backupDir);
    state.backupProblem = null;
    log.info(`Backup made: ${name}, ${files} files, ${bytes} bytes, ${Math.round(performance.now() - t)} ms`);
    if (notDeleted.length) log.error(`Old backups not deleted: ${notDeleted.join(", ")}`);
    return "Backup made.";
  } catch (e) {
    log.error(`Backup failed: ${e.name}: ${e.message}`);
    state.backupProblem = `The last backup failed: ${e.name === "NotFoundError" ? "the backup folder can't be found." : e.message}`;
    throw new Error(state.backupProblem, { cause: e });
  }
}

/** After every change to the files or records. Gives `text` back; throws if the backup failed, with `text` first. */
async function backUpChanges(text = "") {
  if (!state.backupDir || !(await needsBackup(state.store))) return text;
  try {
    await backUpNow();
  } catch (e) {
    throw new Error(`${text} ${e.message}`.trim(), { cause: e });
  }
  return text;
}

const chooseBackupDir = async () => {
  const dir = privateFolder ? await privateDir("backups") : await chooseFolder("ir-nam-backup");
  if (!dir) return;
  await busy("Backing up…", async () => {
    await useBackupDir(dir);
    await remember(as("backup"), dir);
    await state.store.saveSettings({ backupFolder: { ...state.store.settings.backupFolder, name: dir.name }, withoutBackups: undefined });
    log.info(`Backup folder chosen: "${dir.name}"`);
    // With nothing to keep yet, an empty backup would only push out an older one from another data folder.
    return hasData(state.store) ? backUpNow() : `Backups will be made in “${dir.name}”.`;
  });
};

/** The second step of a new start, before anything else can be done (developer, 2026-12-26). */
function backupStep() {
  const without = () => busy("Saving…", async () => {
    await state.store.saveSettings({ withoutBackups: true });
    log.info("Continuing without a backup folder");
  });
  return [el("section", { className: "panel" },
    el("h3", { textContent: "Next, a folder for backups" }),
    el("p", { textContent: `The app backs up your files and records after every change, but only if you choose a folder for the backups. Without one, if “${state.store.dir.name}” is lost or damaged, the app can't load your files back onto a pedal.` }),
    el("p", { textContent: WHERE_BACKUPS_GO }),
    el("div", { className: "bar" }, act("Choose a backup folder…", chooseBackupDir, { className: "main" }), act("Continue without backups", without)))];
}
const WHERE_BACKUPS_GO = "Make a new folder, for example “IR & NAM Manager backups”, anywhere except inside your data folder. Another drive, or a folder that's copied online such as OneDrive, is safest: a failed drive then can't take both.";

/** Said on Home and on each pedal's page while no backups are being made. */
function noticeLine() {
  const notice = backupNotice(state.store.settings, Boolean(state.backupDir), state.backupProblem);
  return notice && el("p", { className: "where" }, el("span", { className: notice.kind, textContent: notice.text }),
    notice.choose ? act("Choose a backup folder…", chooseBackupDir) : null);
}

/** After the data folder is open: the backup folder, if it can be used without asking, and a backup if one is due. */
async function startBackups() {
  state.backupDir = null;
  state.backupProblem = null;
  const dir = await remembered(as("backup"));
  // The browser remembers one backup folder; it's only right for the data folder that names it.
  if (!dir || state.store.settings.backupFolder?.name !== dir.name) return;
  if ((await permission(dir)) !== "granted") return;
  await useBackupDir(dir);
  if (await needsBackup(state.store)) await backUpNow().catch((e) => log.error(e.message));
}

function backupPage() {
  const { settings, dir } = state.store;
  const folder = settings.backupFolder;
  const last = settings.lastBackup;
  const where = el("input", { type: "text", value: folder?.where ?? "", maxLength: 60, onchange: () => state.store.saveSettings({ backupFolder: { ...folder, where: where.value.trim() } }).catch(fail) });
  const reopen = async () => {
    const saved = await remembered(as("backup")).catch(() => null);
    // Another computer, cleared browser data, or another data folder's backups were remembered since.
    if (saved?.name !== folder.name) return chooseBackupDir();
    await busy("Opening the backup folder…", async () => {
      if ((await permission(saved, true)) !== "granted") throw new Error("The backup folder wasn't opened. Choose it again.");
      await useBackupDir(saved);
      return backUpNow();
    });
  };
  return [
    el("section", { className: "panel" }, el("h3", { textContent: "Backups" }),
      el("dl", {}, el("dt", { textContent: "Folder" }), el("dd", { textContent: folder ? folder.name + (state.backupDir ? "" : " (not open)") : "No backup folder chosen" }),
        el("dt", { textContent: "Last backup" }), el("dd", { textContent: last ? when(last.date) : "None" })),
      state.backupProblem ? el("p", { className: "problem", textContent: state.backupProblem }) : null,
      folder ? null : el("p", { className: "warn", textContent: "No backups are being made." }),
      el("p", { textContent: "Each backup is one zip file with everything in your data folder: your saved files, and the record of what's on each pedal." }),
      el("p", { textContent: `${folder ? "The app" : "Once you've chosen a folder, the app"} backs up after every change: a file loaded, a record changed, a saved file deleted. There's one backup for each day, brought up to date as you go.` }),
      el("p", { textContent: `Backups are kept for the last ${KEEP_DAYS} days you made changes. Older ones are deleted.` }),
      folder ? null : el("p", { textContent: WHERE_BACKUPS_GO }),
      folder ? el("label", { className: "field" }, el("span", { textContent: "Where the folder is, as a reminder" }), where) : null,
      el("div", { className: "bar" },
        state.backupDir ? (state.backupProblem ? act("Try again", () => busy("Backing up…", backUpNow), { className: "main" }) : null) : folder ? act(`Open “${folder.name}”`, reopen, { className: "main" }) : null,
        act(folder ? "Choose another folder…" : "Choose a backup folder…", chooseBackupDir, folder ? {} : { className: "main" }))),
    el("section", { className: "panel" }, el("h3", { textContent: "Restoring a backup" }),
      el("p", { textContent: `A backup is restored into a new, empty folder, so your present data folder, “${dir.name}”, isn't changed. On the Home page, press “Use another folder…” and choose the empty folder. The app then lets you pick the backup.` })),
  ];
}

async function privateDir(name) {
  const root = await (await navigator.storage.getDirectory()).getDirectoryHandle("ir-nam-manager", { create: true });
  return root.getDirectoryHandle(`${fake ? "fake" : "private"}-${name}`, { create: true });
}

async function useStore(store) {
  state.store = store;
  state.waiting = null;
  state.slots = {};
  state.noted = {};
  const { problems, links, files } = await store.checkLinks();
  log.info(`Data folder "${store.dir.name}": ${files} files, ${store.records.length} pedals, ${links} links, ${problems.length} problems`);
  for (const m of MODELS) {
    const slots = store.recordsOf(m);
    const best = state.reads[m] ? bestRecord(slots.map((s) => s.record), state.reads[m]) : slots[0]?.record;
    state.slots[m] = slots.find((s) => s.record === best) ?? null;
    if (state.reads[m]) await noteNew(m);
  }
  await remember(as("data"), store.dir);
  await startBackups();
  if (problems.length) throw new Error(problems.join(" "));
}

async function openData(dir) {
  if (await isEmpty(dir)) return welcome(dir);
  let refused = null;
  await busy("Opening…", async () => {
    const store = await Store.open(dir).catch((e) => { refused = e; });
    if (store) await useStore(store);
  });
  if (!refused) return;
  // In a window: a line at the edge of the page was missed (developer, 2026-12-24).
  log.error(`Folder not opened: ${refused.message}`);
  open("That folder can't be used", el("p", { textContent: refused.message }),
    actions(button("Cancel", close), button("Choose another folder…", () => { close(); chooseData(); }, { className: "main" })));
}

const chooseData = async () => {
  try {
    const dir = privateFolder ? await privateDir("data") : await chooseFolder("ir-nam-data");
    if (dir) await openData(dir);
  } catch (e) { fail(e); }
};

/** An empty folder: a new start, or a backup to restore. */
function welcome(dir) {
  const start = async () => { close(); await busy("Opening…", async () => useStore(await Store.open(dir))); };
  const bring = async () => {
    const [zip] = await pickFile(".zip");
    if (!zip) return;
    close();
    let refused = null;
    await busy("Restoring…", async () => {
      const store = await restore(new Uint8Array(await zip.arrayBuffer()), dir).catch((e) => { refused = e; });
      if (!store) return "";
      log.info(`Restored “${zip.name}”`);
      await useStore(store);
      return "Backup restored.";
    });
    if (!refused) return;
    log.error(`Not restored: ${refused.message}${refused.cause ? ` (${refused.cause.message})` : ""}`);
    open("That backup can't be restored", el("p", { className: "name", textContent: zip.name }), el("p", { textContent: refused.message }),
      actions(button("Cancel", close), button("Choose another backup…", bring, { className: "main" })));
  };
  open(`“${dir.name}” is empty`, choices(
    ["Start new here", "Keep your files and records in this folder.", start, { className: "main" }],
    ["Restore a backup…", "Bring back everything from a backup zip.", bring]), actions(button("Cancel", close)));
}

/** Beside this file: once published, the code is in a folder named after the version. */
const drawing = (pedal) => new URL(`./pedal-${pedal}.svg`, import.meta.url).href;

/** Where the app opens: what it's for, a Connect button for each pedal, and where the data is. */
function homePage() {
  const { dir } = state.store;
  const card = (model, src, height) => el("div", { className: `pedal-card ${connected(model) ? "" : "absent"}` },
    el("img", { src, height, alt: "" }),
    el("p", { textContent: connected(model) ? `${model}: connected` : model }),
    connectButton(model));
  return [
    el("p", { className: "lead", textContent: "Loads IR and NAM files onto your GP-50 and GP-200, and keeps a record of which file is where." }),
    el("p", { textContent: "Plug in one pedal or both by USB and turn them on, then press each pedal's Connect button. Don't use Valeton's software at the same time." }),
    el("div", { className: "pedals" }, card("GP-200", drawing("gp200"), 200), card("GP-50", drawing("gp50"), 200)),
    el("p", { className: "where" }, `Your files and records are in the folder “${dir.name}”. `, act("Use another folder…", chooseData, { className: "quiet" })),
    noticeLine(),
  ];
}

function startPage() {
  if (state.elsewhere) return [el("section", { className: "panel" }, el("h3", { textContent: "The app is already open in another window" }),
    el("p", { textContent: "Only one window or tab can be used at a time, so that two can't overwrite each other's records. Use the other one, or close it: this one then carries on by itself." }))];
  if (unsupported) return [el("section", { className: "panel" }, el("h3", { textContent: "This browser can't run the app" }), el("p", { textContent: unsupported }))];
  const reopen = () => busy("Opening…", async () => {
    if ((await permission(state.waiting, true)) !== "granted") throw new Error("The folder wasn't opened.");
    const saved = await remembered(as("backup"));
    if (saved) await permission(saved, true);
    await useStore(await Store.open(state.waiting));
  });
  return [el("section", { className: "panel" },
    el("h3", { textContent: "First, a folder for your files" }),
    el("p", { textContent: state.waiting ? `Your files and records are in “${state.waiting.name}”.` : "Pick an empty folder or create a new one, for example “IR & NAM Manager” in Documents. It will hold copies of all the IR and NAM files you load onto your pedals, and the record of which file is where. If you've used the app before, choose the folder you used then." }),
    el("div", { className: "bar" }, state.waiting ? act(`Open “${state.waiting.name}”`, reopen, { className: "main" }) : null,
      act("Choose a folder…", chooseData, state.waiting ? {} : { className: "main" })))];
}

const HELP_BUTTONS = {
  report: () => {
    const said = el("p", { role: "status" });
    return el("div", {}, el("div", { className: "bar" }, button("Report a problem", () => said.replaceChildren(...reportProblem()), { className: "main" }),
      button("Save log only", () => { said.textContent = `Saved ${saveLog()}.`; })), said);
  },
};

/** Saves the log and opens GitHub's form in a new tab. The app sends nothing. Gives what to say, with the same link in case the browser blocked the tab. */
function reportProblem() {
  log.info("Report a problem: saving the log and opening GitHub's form");
  const logFile = saveLog();
  const link = (text) => el("a", { target: "_blank", rel: "noopener", textContent: text, href: issueUrl({
    version: VERSION, browser: browserSummary(navigator.userAgentData, navigator.userAgent), lastError: log.lastError, logFile,
    pedals: MODELS.filter(connected).map((m) => state.reads[m].device),
  }) });
  const opener = link("");
  document.body.append(opener);
  opener.click();
  opener.remove();
  return [`Saved ${logFile}. In the GitHub tab, say what happened and drag that file into the text box. No GitHub tab? `, link("Open GitHub's form"), "."];
}

function helpPage() {
  return HELP.map(([heading, content]) => el("section", { className: "panel help" }, el("h2", { textContent: heading }),
    ...content.map((c) => (c.button ? HELP_BUTTONS[c.button]() : Array.isArray(c) ? el("ol", {}, ...c.map((step) => formatted("li", step))) : formatted("p", c)))));
}

// ---------------------------------------------------------------- page

const go = (tab) => { state.tab = tab; say(""); render(); window.scrollTo(0, 0); };

function render() {
  // A pedal has a page once it's connected, or if something is on record for it.
  const asking = state.store && asksForBackupFolder(state.store.settings);
  const tabs = state.store && !asking ? ["Home", ...MODELS.filter((m) => connected(m) || slotOf(m)), "Saved files", "Backup", "Help"] : ["Home", "Help"];
  if (!tabs.includes(state.tab)) state.tab = "Home";
  $("#tabs").replaceChildren(...tabs.map((t) => el("button", { type: "button", "aria-current": t === state.tab ? "page" : "false", textContent: t, onclick: () => go(t) })));
  const page = { Home: asking ? backupStep : state.store ? homePage : startPage, "Saved files": filesPage, Backup: backupPage, Help: helpPage }[state.tab]?.() ?? pedalPage(state.tab);
  $("#page").replaceChildren(...page.filter(Boolean));
}

/** Saves the log as a file, and gives its name. */
function saveLog() {
  const now = new Date();
  const text = log.text([`IR & NAM Manager log, ${VERSION}`, `Saved: ${now}`, `Browser: ${navigator.userAgent}`, `Page: ${location.href}`, `Opened as: ${offline()}`]);
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const fileName = `ir-nam-manager_${now.toISOString().slice(0, 19).replace(/[T:]/g, "-")}.log`;
  el("a", { href: url, download: fileName }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  log.info(`Log saved: ${fileName}`);
  return fileName;
}

window.addEventListener("error", (e) => fail(e.error ?? new Error(e.message)));
window.addEventListener("unhandledrejection", (e) => fail(e.reason instanceof Error ? e.reason : new Error(String(e.reason))));
window.addEventListener("beforeunload", (e) => { if (locked) e.preventDefault(); });

let offline = () => "not known";
async function start() {
  log.info(`IR & NAM Manager, ${VERSION}`);
  offline = startOffline(log, BUILD);
  if (unsupported) {
    log.error(`Unsupported browser: ${unsupported}`);
    return render();
  }
  await onlyWindow(navigator.locks, `ir-nam-manager ${as("window")}`, () => {
    log.info("Open in another window: waiting for it to close");
    state.elsewhere = true;
    render();
  });
  if (state.elsewhere) log.info("The other window was closed: carrying on");
  state.elsewhere = false;
  const saved = await remembered(as("data")).catch(() => null);
  if (saved && (await permission(saved)) === "granted" && !(await isEmpty(saved).catch(() => true))) await openData(saved);
  else if (saved && !privateFolder) state.waiting = saved;
  render();
}
start().catch((e) => { fail(e); render(); });
