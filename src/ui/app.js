// The app's screens: a page per pedal, the library, and backups.
//
// ?fake     fake pedals, and a folder in the browser's own storage
// ?private  real pedals, with that same private folder (for development)

import { backUp, backupFolderProblem, needsBackup, restore } from "../core/backup.js";
import { kindOfFile, loadFile, toLoadAgain } from "../core/loader.js";
import { Logger } from "../core/log.js";
import { isDst, placeLabel, placeNumber, readNames } from "../core/name-check.js";
import { NAME_MAX, nameFromFile, nameProblem } from "../core/pedal-names.js";
import { bestRecord, compare, newRecord, PROBLEMS, withEntry, withIdentity, withIgnored, withNames } from "../core/record.js";
import { isEmpty, Store } from "../core/store.js";
import { convert } from "./convert.js";
import { $, button, el, plural, when } from "./dom.js";
import { chooseFolder, permission, remember, remembered } from "./folders.js";
import { Pedals } from "./pedals.js";

const VERSION = "test version 2";
const MODELS = ["GP-50", "GP-200"];
const KIND_NAME = { ir: "IR", snapTone: "NAM" };
const params = new URLSearchParams(location.search);
const fake = params.has("fake");
const privateFolder = fake || params.has("private");
/** What a folder is remembered as; the development modes keep theirs apart. */
const as = (which) => (privateFolder ? `${fake ? "fake" : "private"} ${which}` : which);

const log = new Logger();
log.debugEnabled = true;
const state = {
  store: null, waiting: null, // `waiting`: the remembered data folder, needing a click
  backupDir: null, backupProblem: null,
  tab: "GP-50", busy: false,
  reads: {}, errors: {}, slots: {}, // by model: the last full read, why it failed, the record in use
};
const pedals = new Pedals({ log, fake, onChange: (now) => { portsChanged(now).catch(fail); } });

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
const connected = (model) => pedals.connected().includes(model);
/** Rows for the pedal's page; an unused record stands in until something is recorded. */
const rowsOf = (model) => compare(slotOf(model)?.record ?? newRecord(model, model), connected(model) ? state.reads[model] : null);

async function changeRecord(model, change) {
  const slot = slotOf(model);
  state.slots[model] = await state.store.saveRecord(slot, change(slot?.record ?? newRecord(model, model)));
}

function pickFile(accept, multiple = false) {
  return new Promise((resolve) => {
    const input = el("input", { type: "file", accept, multiple });
    input.onchange = () => resolve([...input.files]);
    input.oncancel = () => resolve([]);
    input.click();
  });
}

async function addToLibrary(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = kindOfFile(bytes);
  if (!kind) throw new Error(`“${file.name}” isn't a WAV or NAM file.`);
  if (kind === "ir") await convert("GP-200", "ir", bytes); // says why if it can't be used
  return state.store.addFile({ name: file.name, kind, bytes });
}

// ---------------------------------------------------------------- pedals

async function readPedal(model) {
  const read = await pedals.use(model, (ports) => readNames(model, { ...ports, log }));
  state.errors[model] = read.error;
  if (read.error) {
    delete state.reads[model];
    throw new Error(`The ${model} couldn't be read. ${read.error}`);
  }
  state.reads[model] = read;
  if (!state.store) return;
  const slots = state.store.recordsOf(model);
  const best = bestRecord(slots.map((s) => s.record), read);
  const current = slotOf(model);
  if (!current || !current.chosen) state.slots[model] = slots.find((s) => s.record === best) ?? null;
}

async function portsChanged(now) {
  for (const m of MODELS) if (!now.includes(m)) delete state.reads[m];
  if (state.busy) return;
  const fresh = now.filter((m) => !state.reads[m]);
  if (fresh.length) await readAll(fresh);
  else render();
}

const readAll = (models) => busy(`Reading the ${models.join(" and the ")}…`, async () => {
  for (const m of models) await readPedal(m);
});

const connect = () => busy("Looking for pedals…", async () => {
  await pedals.start();
  const now = pedals.connected();
  if (!now.length) throw new Error("No pedal found. Check that it's on and connected by USB.");
  for (const m of now) await readPedal(m);
  if (!now.includes(state.tab) && MODELS.includes(state.tab)) state.tab = now[0];
});

const STATUS = {
  match: "Name matches", recorded: "On record", empty: "", unknown: "Name only", ignored: "Ignored",
  different: "Different name", missing: "Missing", new: "Not identified", unexpected: "Can't tell",
};

/** The pedal and the record disagree. A "new" file is no disagreement: other software loaded it. */
const MISMATCH = PROBLEMS.filter((s) => s !== "new");

function placeRow(model, row) {
  const { pedal, entry, before, status } = row;
  const shown = pedal ? (pedal.state === "empty" ? "" : pedal.name) : entry?.name ?? "";
  const was = before.find((e) => e.state === "loaded" && !(e.file === entry?.file && e.name === entry?.name));
  const label = placeLabel(model, row);
  const can = connected(model) && state.reads[model];
  let action = null;
  if (can && ["new", "unknown"].includes(status)) action = act("Identify…", () => sortOut(model, row), { "aria-label": `Identify ${label}` });
  else if (MISMATCH.includes(status) || status === "ignored") action = act("Sort out…", () => sortOut(model, row), { "aria-label": `Sort out ${label}` });
  else if (can && status !== "unexpected") action = act(status === "empty" ? "Load…" : "Replace…", () => loadDialog(model, row), { "aria-label": `Load ${label}` });
  return el("tr", { className: MISMATCH.includes(status) ? "attention" : status === "new" ? "fresh" : "" },
    el("td", { className: "c-n", textContent: placeNumber(model, row) }),
    el("td", { className: "c-pedal name", textContent: shown || (status === "empty" ? "–" : "") }),
    el("td", {}, entry?.state === "loaded" ? entry.fileName ?? "" : "",
      was ? el("button", { type: "button", className: "quiet small", textContent: `Before: ${was.fileName ?? was.name}`, onclick: () => history(model, row) }) : null),
    el("td", { className: `c-status ${MISMATCH.includes(status) ? "warn" : "muted"}`, textContent: STATUS[status] }),
    el("td", { className: "c-do" }, action));
}

function placeTable(model, title, rows) {
  const group = (text) => el("tr", { className: "group" }, el("th", { colSpan: 5, textContent: text }));
  const body = [];
  for (const r of rows) {
    if (model === "GP-200" && r.kind === "snapTone" && r.number === 1) body.push(group("AMP"));
    if (isDst(model, r) && placeNumber(model, r) === 1) body.push(group("DST"));
    body.push(placeRow(model, r));
  }
  return el("table", {}, el("caption", { textContent: title }),
    el("thead", {}, el("tr", {}, el("th", { className: "c-n", textContent: "No." }), el("th", { className: "c-pedal", textContent: "On the pedal" }),
      el("th", { textContent: "File" }), el("th", { className: "c-status", textContent: "Status" }), el("th", { className: "c-do" }))),
    el("tbody", {}, ...body));
}

/** Files that other software put on the pedal, and what to do next. */
function foundPanel(model, found) {
  const keep = () => busy("Saving…", async () => {
    await changeRecord(model, (r) => withNames(r, found, new Date().toISOString()));
    return `${plural(found.length, "name")} recorded.`;
  });
  return el("section", { className: "panel found" },
    el("h3", { textContent: `This ${model} has ${plural(found.length, "file")} that this app didn't load` }),
    el("p", { textContent: found.length === 1
      ? "It's marked “Not identified”. If you know which file it is, press Identify… beside it, or record just its name for now. You can also leave it."
      : "They're marked “Not identified”. If you know which file one is, press Identify… beside it, or record just the names for now. You can also leave them." }),
    el("p", { textContent: "To load a file, press Load… beside an empty place." }),
    act(found.length === 1 ? "Record the name" : `Record all ${found.length} names`, keep));
}

function pedalPage(model) {
  const slot = slotOf(model);
  const slots = state.store.recordsOf(model);
  const on = connected(model) && state.reads[model];
  const rows = rowsOf(model);
  const attention = rows.filter((r) => MISMATCH.includes(r.status)).length;
  const found = rows.filter((r) => r.status === "new");
  const again = on && slot ? toLoadAgain(rows, slot.record, state.store) : [];
  const text = on ? `Connected (${on.device}). ${attention ? `${plural(attention, "place doesn't", "places don't")} match the record.` : found.length ? "" : "Everything matches the record."}`
    : !connected(model) ? "Not connected. This is the record."
      : state.errors[model] ? "Connected, but it couldn't be read. This is the record." : state.busy ? "Reading the pedal…" : "Connected, not read yet. This is the record.";
  const which = slots.length > 1 ? el("select", {
    disabled: state.busy, "aria-label": `Which ${model}`,
    onchange: (e) => { state.slots[model] = Object.assign(slots[e.target.value], { chosen: true }); render(); },
  }, ...slots.map((s, i) => el("option", { value: i, textContent: s.record.name, selected: s === slot }))) : el("h2", { textContent: slot?.record.name ?? model });
  return [
    el("div", { className: "bar" }, which,
      slot ? act("Rename…", () => renamePedal(model), { className: "quiet" }) : null,
      slot && on ? act("This is another pedal…", () => anotherPedal(model), { className: "quiet" }) : null,
      el("span", { className: attention ? "warn" : "muted", textContent: text }), el("span", { className: "grow" }),
      again.length ? act(`Load ${again.length} again…`, () => loadAgain(model, again)) : null,
      connected(model) ? act("Read again", () => readAll([model])) : act("Connect", connect, { className: "main" })),
    on && found.length ? foundPanel(model, found) : null,
    el("div", { className: "columns" },
      placeTable(model, "User IRs", rows.filter((r) => r.kind === "ir")),
      placeTable(model, "SnapTones (NAM)", rows.filter((r) => r.kind === "snapTone"))),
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

/** A question with one text answer. */
function askText(title, label, value, okText, onOk) {
  const input = el("input", { type: "text", value, maxLength: 40 });
  const ok = async () => {
    const answer = input.value.trim();
    if (!answer) return;
    close();
    try { await onOk(answer); } catch (e) { fail(e); }
    render();
  };
  input.onkeydown = (e) => { if (e.key === "Enter") ok(); };
  open(title, el("label", { className: "field" }, el("span", { textContent: label }), input),
    actions(button("Cancel", close), button(okText, ok, { className: "main" })));
  input.select();
}

const renamePedal = (model) => askText(`Rename this ${model}`, "Name in this app", slotOf(model).record.name, "Rename",
  (name) => changeRecord(model, (r) => ({ ...r, name })));

const anotherPedal = (model) => askText(`Another ${model}`, "Name for this pedal", `${model} no. ${state.store.recordsOf(model).length + 1}`, "Add",
  async (name) => { state.slots[model] = Object.assign(await state.store.saveRecord(null, newRecord(model, name)), { chosen: true }); });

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
  const go = button(`Load onto the ${model}`, () => run(), { className: "main" });
  const fill = () => select.replaceChildren(el("option", { value: "", textContent: files().length ? "Choose…" : "None yet" }),
    ...files().map((f) => el("option", { value: f.id, textContent: f.name, selected: f.id === chosen })));
  const check = () => {
    const same = read.places.filter((p) => p.state === "loaded" && p.kind === row.kind && p.number !== row.number && p.name === name.value.trim());
    note.textContent = chosen ? nameProblem(model, name.value.trim()) ?? (same.length ? `${same.map((p) => placeLabel(model, p)).join(", ")} already has this name, so the two will look the same.` : "") : "";
    go.disabled = !chosen || !!nameProblem(model, name.value.trim());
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
      const added = await addToLibrary(file);
      if (added.kind !== row.kind) throw new Error(`“${file.name}” is ${added.kind === "ir" ? "an IR" : "a NAM"}; this place takes ${row.kind === "ir" ? "an IR" : "a NAM"}. It's in the library.`);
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
    note, row.kind === "snapTone" ? el("p", { className: "muted small", textContent: "Converting a NAM takes about a minute." }) : null,
    actions(button("Cancel", close), go));
  fill();
  suggest();
}

function loadAgain(model, list) {
  open(`Load ${plural(list.length, "file")} again`,
    el("p", { textContent: `Puts these back on the ${model}, replacing what's in those places now.` }),
    el("ul", { className: "plain" }, ...list.map(({ item, expected }) => el("li", {},
      `${placeLabel(model, item)}: ${state.store.fileById(item.file).name}`,
      expected.state === "loaded" ? el("span", { className: "warn", textContent: ` replaces “${expected.name}”` }) : null))),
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
  locked = false;
  state.busy = false;
  const left = list.length - done - problems.length;
  if (problems.length) {
    open("Not finished", el("p", { textContent: `${done} of ${list.length} loaded.` }), ...problems.map((p) => el("p", { className: "problem", textContent: p })),
      left ? el("p", { textContent: `${plural(left, "file")} not tried.` }) : null, actions(button("Close", close, { className: "main" })));
    say("");
  } else {
    close();
    say(list.length === 1 ? `Loaded “${list[0].item.name}” into ${placeLabel(model, list[0].item)}.` : `Loaded ${done} files.`);
  }
  if (!state.reads[model] && connected(model)) await readAll([model]);
  render();
}

/** The pedal and the record disagree in one place. */
function sortOut(model, row) {
  const { kind, number, pedal, entry, status } = row;
  const file = entry?.file ? state.store.fileById(entry.file) : null;
  const ours = entry?.state === "loaded";
  const save = (text, change) => () => { close(); busy("Saving…", async () => { await changeRecord(model, change); return text; }); };
  const label = placeLabel(model, row);
  const choice = (title, detail, onclick) => el("button", { type: "button", onclick }, title, el("span", { className: "small", textContent: detail }));
  const note = el("p", { className: "problem small" });
  const supply = async () => {
    const [picked] = await pickFile(kind === "ir" ? ".wav" : ".nam");
    if (!picked) return;
    try {
      const added = await addToLibrary(picked);
      if (added.kind !== kind) throw new Error(`“${picked.name}” is the wrong kind of file for this place.`);
      save(`${label} recorded.`, (r) => withIdentity(r, kind, number, { file: added, name: pedal.name, date: new Date().toISOString() }))();
    } catch (e) {
      log.error(e.message);
      note.textContent = e.message;
    }
  };
  const unknown = save(`${label} recorded.`, (r) => withNames(r, [row], new Date().toISOString()));
  open(label,
    el("dl", {}, el("dt", { textContent: "On the pedal" }), el("dd", { className: "name", textContent: pedal.state === "empty" ? "Empty" : pedal.name }),
      el("dt", { textContent: "On record" }), el("dd", { className: "name", textContent: status === "unknown" ? "The name only" : ours ? `${entry.name}${entry.fileName ? ` (${entry.fileName})` : ""}` : "Nothing" })),
    el("div", { className: "choices" },
      ours && file ? choice("Load ours again", "Replaces what's on the pedal.", () => loadDialog(model, row, { file: file.id, name: entry.name })) : null,
      pedal.state === "loaded" ? choice("Choose the file it is…", "You know which file was loaded there.", supply) : null,
      pedal.state === "loaded" && status !== "unknown" ? choice("Record the name only", "The contents stay unknown.", unknown) : null,
      pedal.state === "empty" ? choice("Record it as empty", "", save(`${label} recorded as empty.`, (r) => withEntry(r, kind, number, { state: "empty", date: new Date().toISOString() }))) : null,
      !["ignored", "unknown"].includes(status) ? choice("Ignore", "Until it changes again.", save("", (r) => withIgnored(r, kind, number, pedal))) : null,
      choice("Load something else…", "Replaces what's on the pedal.", () => loadDialog(model, row))),
    note, actions(button("Cancel", close)));
}

// ---------------------------------------------------------------- library

function filesPage() {
  const files = state.store.library.files.toSorted((a, b) => a.name.localeCompare(b.name));
  const add = async () => {
    const picked = await pickFile(".wav,.nam", true);
    if (!picked.length) return;
    busy("Adding files…", async () => {
      const problems = [];
      const size = state.store.library.files.length;
      for (const f of picked) await addToLibrary(f).catch((e) => problems.push(e.message));
      const added = state.store.library.files.length - size;
      const same = picked.length - added - problems.length;
      if (problems.length) throw new Error(`${added} added. ${problems.join(" ")}`);
      return `${plural(added, "file")} added${same ? `, ${same} already here` : ""}.`;
    });
  };
  const remove = (f, before) => open("Delete this file?", el("p", { className: "name", textContent: f.name }),
    before.length ? el("p", { textContent: "It was on a pedal before. That history keeps its name, but the file can't be put back." }) : null,
    actions(button("Cancel", close), button("Delete", () => { close(); busy("Deleting…", async () => { await state.store.deleteFile(f.id); return "Deleted."; }); }, { className: "main" })));
  return [
    el("div", { className: "bar" }, el("h2", { textContent: "Files" }), el("span", { className: "muted", textContent: plural(files.length, "file") }), el("span", { className: "grow" }), act("Add files…", add, { className: "main" })),
    files.length ? el("table", {}, el("thead", {}, el("tr", {}, el("th", { textContent: "File" }), el("th", { className: "c-n", textContent: "Kind" }), el("th", { textContent: "On" }), el("th", { className: "c-do" }))),
      el("tbody", {}, ...files.map((f) => {
        const uses = state.store.usesOf(f.id);
        return el("tr", {}, el("td", { className: "name", textContent: f.name }), el("td", { className: "c-n", textContent: KIND_NAME[f.kind] }),
          el("td", { textContent: uses.now.map((u) => `${u.record.name}, ${placeLabel(u.record.model, u)}`).join("; ") || "–" }),
          el("td", { className: "c-do" }, uses.now.length ? null : act("Delete…", () => remove(f, uses.before), { "aria-label": `Delete ${f.name}` })));
      }))) : el("p", { className: "muted", textContent: "Files you load onto a pedal are kept here." }),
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
    const { name } = await backUp(state.store, state.backupDir);
    state.backupProblem = null;
    log.info(`Backup made: ${name}`);
    return "Backup made.";
  } catch (e) {
    state.backupProblem = `The last backup failed: ${e.name === "NotFoundError" ? "the backup folder can't be found." : e.message}`;
    throw new Error(state.backupProblem);
  }
}

const chooseBackupDir = async () => {
  const dir = privateFolder ? await privateDir("backups") : await chooseFolder("ir-nam-backup");
  if (!dir) return;
  await busy("Backing up…", async () => {
    await useBackupDir(dir);
    await remember(as("backup"), dir);
    await state.store.saveSettings({ backupFolder: { ...state.store.settings.backupFolder, name: dir.name } });
    return backUpNow();
  });
};

/** After the data folder is open: the backup folder, if it can be used without asking, and a backup if one is due. */
async function startBackups() {
  state.backupDir = null;
  const dir = await remembered(as("backup"));
  if (!dir || (await permission(dir)) !== "granted") return;
  await useBackupDir(dir);
  if (await needsBackup(state.store)) await backUpNow().catch((e) => log.error(e.message));
}

function backupPage() {
  const { settings, dir } = state.store;
  const folder = settings.backupFolder;
  const last = settings.lastBackup;
  const where = el("input", { type: "text", value: folder?.where ?? "", maxLength: 60, onchange: () => state.store.saveSettings({ backupFolder: { ...folder, where: where.value.trim() } }).catch(fail) });
  const reopen = () => busy("Opening the backup folder…", async () => {
    const saved = await remembered(as("backup"));
    if (!saved || (await permission(saved, true)) !== "granted") throw new Error("The backup folder wasn't opened. Choose it again.");
    await useBackupDir(saved);
    return backUpNow();
  });
  return [
    el("section", { className: "panel" }, el("h3", { textContent: "Backups" }),
      el("dl", {}, el("dt", { textContent: "Folder" }), el("dd", { textContent: folder ? folder.name + (state.backupDir ? "" : " (not open)") : "No backup folder chosen" }),
        el("dt", { textContent: "Last backup" }), el("dd", { textContent: last ? when(last.date) : "None" })),
      state.backupProblem ? el("p", { className: "problem", textContent: state.backupProblem }) : null,
      el("p", { className: "muted", textContent: "A backup is made when the app opens, if anything changed. The last five are kept. Use another drive or a synced folder." }),
      folder ? el("label", { className: "field" }, el("span", { textContent: "Where the folder is, as a reminder" }), where) : null,
      el("div", { className: "bar" },
        state.backupDir ? act("Back up now", () => busy("Backing up…", backUpNow), { className: "main" }) : folder ? act(`Open “${folder.name}”`, reopen, { className: "main" }) : null,
        act(folder ? "Choose another folder…" : "Choose a backup folder…", chooseBackupDir, folder ? {} : { className: "main" }))),
    el("section", { className: "panel" }, el("h3", { textContent: "Data folder" }), el("p", { textContent: `“${dir.name}”` }),
      el("p", { className: "muted", textContent: "To restore a backup, use an empty folder; the app then asks which backup." }),
      act("Use another folder…", chooseData)),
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
  const { problems, links, files } = await store.checkLinks();
  log.info(`Data folder "${store.dir.name}": ${files} files, ${store.records.length} pedals, ${links} links, ${problems.length} problems`);
  for (const m of MODELS) {
    const slots = store.recordsOf(m);
    const best = state.reads[m] ? bestRecord(slots.map((s) => s.record), state.reads[m]) : slots[0]?.record;
    state.slots[m] = slots.find((s) => s.record === best) ?? null;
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
  if (!refused) return autoConnect();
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
  const start = async () => { close(); await busy("Opening…", async () => useStore(await Store.open(dir))); await autoConnect(); };
  const bring = async () => {
    const [zip] = await pickFile(".zip");
    if (!zip) return;
    close();
    await busy("Restoring…", async () => { await useStore(await restore(new Uint8Array(await zip.arrayBuffer()), dir)); return "Backup restored."; });
    await autoConnect();
  };
  open(`“${dir.name}” is empty`, el("div", { className: "choices" },
    el("button", { type: "button", className: "main", onclick: start }, "Start new here", el("span", { className: "small", textContent: "Keep your files and records in this folder." })),
    el("button", { type: "button", onclick: bring }, "Restore a backup…", el("span", { className: "small", textContent: "Bring back everything from a backup zip." }))), actions(button("Cancel", close)));
}

function startPage() {
  if (!privateFolder && !window.showDirectoryPicker) return [el("section", { className: "panel" }, el("p", { textContent: "This browser can't keep files in a folder. Use Edge or Chrome on a computer." }))];
  const reopen = () => busy("Opening…", async () => {
    if ((await permission(state.waiting, true)) !== "granted") throw new Error("The folder wasn't opened.");
    const saved = await remembered(as("backup"));
    if (saved) await permission(saved, true);
    await useStore(await Store.open(state.waiting));
  }).then(autoConnect);
  return [el("section", { className: "panel" },
    el("h3", { textContent: "Data folder" }),
    el("p", { textContent: state.waiting ? `Your files and records are in “${state.waiting.name}”.` : "Your IR and NAM files, and what's on each pedal, are kept in a folder you choose. Make a new one, for example “Valeton Tracker” in Documents, or choose the one you used before." }),
    el("div", { className: "bar" }, state.waiting ? act(`Open “${state.waiting.name}”`, reopen, { className: "main" }) : null,
      act("Choose a folder…", chooseData, state.waiting ? {} : { className: "main" })))];
}

// ---------------------------------------------------------------- page

function render() {
  const tabs = state.store ? [...MODELS, "Files", "Backup"] : [];
  $("#tabs").replaceChildren(...tabs.map((t) => el("button", { type: "button", "aria-current": t === state.tab ? "page" : "false", onclick: () => { state.tab = t; say(""); render(); } },
    MODELS.includes(t) ? el("span", { className: `dot ${connected(t) ? "on" : ""}`, title: connected(t) ? "Connected" : "Not connected" }) : null, t,
    t === "Backup" && (state.backupProblem || !state.backupDir) ? el("span", { className: "warn", title: "Needs attention", textContent: " •" }) : null)));
  const page = !state.store ? startPage() : state.tab === "Files" ? filesPage() : state.tab === "Backup" ? backupPage() : pedalPage(state.tab);
  $("#page").replaceChildren(...page.filter(Boolean));
}

function saveLog() {
  const now = new Date();
  const text = log.text([`IR & NAM Manager log, ${VERSION}`, `Saved: ${now}`, `Browser: ${navigator.userAgent}`, `Page: ${location.href}`]);
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  el("a", { href: url, download: `ir-nam-manager_${now.toISOString().slice(0, 19).replace(/[T:]/g, "-")}.log` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

async function autoConnect() {
  if (state.store && !pedals.access && (fake || (await Pedals.allowed()))) {
    await pedals.start();
    if (pedals.connected().length) await connect();
  }
}

window.addEventListener("error", (e) => fail(e.error ?? new Error(e.message)));
window.addEventListener("unhandledrejection", (e) => fail(e.reason instanceof Error ? e.reason : new Error(String(e.reason))));
window.addEventListener("beforeunload", (e) => { if (locked) e.preventDefault(); });
$("#save-log").addEventListener("click", saveLog);

async function start() {
  log.info(`IR & NAM Manager, ${VERSION}`);
  const saved = await remembered(as("data")).catch(() => null);
  if (saved && (await permission(saved)) === "granted" && !(await isEmpty(saved).catch(() => true))) await openData(saved);
  else if (saved && !privateFolder) state.waiting = saved;
  render();
}
start().catch((e) => { fail(e); render(); });
