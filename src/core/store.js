// The data folder: the user's files, and what was loaded where, as plain files
// (DESIGN.md, "Storage layout"). The only code that knows how data is stored.

import { usesOf } from "./record.js";

export const FORMAT = 1;
const APP = "valeton-ir-nam-manager";
const README = `This folder belongs to the IR & NAM Manager for Valeton GP-50 and GP-200 pedals.

library\\files   your IR and NAM files, as you added them
library.json    a list of them
pedals          which file was loaded where, one file per pedal

To back it up, use the app's Backup page, or copy this whole folder.
Please don't rename or edit what's inside.
`.replaceAll("\n", "\r\n");

export async function sha256(bytes) {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(d, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function readBytes(dir, name) {
  const file = await (await dir.getFileHandle(name)).getFile();
  return new Uint8Array(await file.arrayBuffer());
}

export async function writeFile(dir, name, data) {
  const out = await (await dir.getFileHandle(name, { create: true })).createWritable();
  try {
    await out.write(data);
    await out.close(); // the old file stays until this succeeds
  } catch (e) {
    await out.abort?.().catch(() => {});
    throw e;
  }
}

/** null if there's no such file. A damaged one throws: it must never be taken for an empty one and written over. */
async function readJson(dir, name) {
  let bytes;
  try {
    bytes = await readBytes(dir, name);
  } catch (e) {
    if (e.name === "NotFoundError") return null;
    throw e;
  }
  let value;
  try {
    value = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new Error(`${name} is damaged. Nothing was changed. Restore a backup.`);
  }
  if (value?.format > FORMAT) throw new Error(`${name} was written by a newer version of this app.`);
  return value;
}

const toJson = (value) => `${JSON.stringify(value, null, 2)}\n`;

export class Store {
  /** Opens a data folder, or sets up an empty one. Refuses a folder that holds something else. */
  static async open(dir) {
    const settings = await readJson(dir, "settings.json");
    if (settings ? settings.app !== APP : !(await isEmpty(dir))) {
      throw new Error(`“${dir.name}” has other files in it. Choose an empty folder, or the one this app used before.`);
    }
    const store = new Store();
    store.dir = dir;
    store.libraryDir = await dir.getDirectoryHandle("library", { create: true });
    store.filesDir = await store.libraryDir.getDirectoryHandle("files", { create: true });
    store.pedalsDir = await dir.getDirectoryHandle("pedals", { create: true });
    store.library = (await readJson(store.libraryDir, "library.json")) ?? { format: FORMAT, files: [] };
    store.records = []; // { file: "gp-50.json", record }
    for await (const [name, handle] of store.pedalsDir.entries()) {
      if (handle.kind === "file" && name.endsWith(".json")) store.records.push({ file: name, record: await readJson(store.pedalsDir, name) });
    }
    store.records.sort((a, b) => a.file.localeCompare(b.file));
    store.settings = settings ?? { format: FORMAT, app: APP };
    if (!settings) {
      await writeFile(dir, "README.txt", README);
      await store.saveSettings({});
    }
    return store;
  }

  async saveSettings(changes) {
    const next = { ...this.settings, ...changes };
    await writeFile(this.dir, "settings.json", toJson(next));
    this.settings = next;
  }

  recordsOf(model) { return this.records.filter((r) => r.record.model === model); }

  /** Saves a pedal's record; `slot` is an item of `records`, or null for a new pedal. */
  async saveRecord(slot, record) {
    const taken = new Set(this.records.map((r) => r.file));
    const base = record.model.toLowerCase();
    let file = slot?.file;
    for (let n = 1; !file; n++) {
      const name = n === 1 ? `${base}.json` : `${base}-${n}.json`;
      if (!taken.has(name)) file = name;
    }
    await writeFile(this.pedalsDir, file, toJson(record));
    if (slot) {
      slot.record = record;
      return slot;
    }
    this.records.push({ file, record });
    return this.records.at(-1);
  }

  fileById(id) { return this.library.files.find((f) => f.id === id) ?? null; }

  /** Adds a file, once: the same contents again give the entry already there. */
  async addFile({ name, kind, bytes }) {
    const id = await sha256(bytes);
    const known = this.fileById(id);
    if (known) return known;
    const taken = new Set();
    for await (const n of this.filesDir.keys()) taken.add(n.toLowerCase());
    const [, stem, ext] = /^(.*?)(\.[^.]*)?$/s.exec(name.replace(/[\\/:*?"<>|\x00-\x1f]/g, "_"));
    let stored;
    for (let n = 1; !stored || taken.has(stored.toLowerCase()); n++) stored = n === 1 ? stem + (ext ?? "") : `${stem} (${n})${ext ?? ""}`;
    await writeFile(this.filesDir, stored, bytes);
    const entry = { id, name, stored, kind, size: bytes.length, added: new Date().toISOString() };
    await this._saveLibrary([...this.library.files, entry]);
    return entry;
  }

  async _saveLibrary(files) {
    const next = { ...this.library, files };
    await writeFile(this.libraryDir, "library.json", toJson(next));
    this.library = next;
  }

  /** The file's bytes; throws if they aren't what was added. */
  async readFile(id) {
    const entry = this.fileById(id);
    if (!entry) throw new Error("That file isn't in the library.");
    let bytes;
    try {
      bytes = await readBytes(this.filesDir, entry.stored);
    } catch (e) {
      throw new Error(e.name === "NotFoundError" ? `“${entry.stored}” is missing from the data folder.` : `“${entry.stored}” can't be read: ${e.message}`);
    }
    if ((await sha256(bytes)) !== id) throw new Error(`“${entry.stored}” in the data folder has been changed.`);
    return bytes;
  }

  usesOf(id) { return usesOf(this.records.map((r) => r.record), id); }

  /** Refuses while a pedal's record says the file is on it now. */
  async deleteFile(id) {
    if (this.usesOf(id).now.length) throw new Error("A pedal still uses this file.");
    const entry = this.fileById(id);
    await this._saveLibrary(this.library.files.filter((f) => f.id !== id));
    await this.filesDir.removeEntry(entry.stored).catch((e) => { if (e.name !== "NotFoundError") throw e; });
  }

  /** Every file a pedal has now is in the library, and every library file exists. */
  async checkLinks() {
    const present = new Set();
    for await (const n of this.filesDir.keys()) present.add(n);
    const problems = this.library.files.filter((f) => !present.has(f.stored)).map((f) => `“${f.stored}” is missing from the data folder.`);
    let links = 0;
    for (const { record } of this.records) {
      for (const [key, { entries }] of Object.entries(record.places)) {
        const e = entries.at(-1);
        if (!e?.file) continue;
        links++;
        if (!this.fileById(e.file)) problems.push(`${record.name}, ${key}: “${e.fileName}” isn't in the library.`);
      }
    }
    return { links, files: this.library.files.length, problems };
  }

  /** Changes whenever the library or a pedal's record does. */
  async fingerprint() {
    return sha256(new TextEncoder().encode(toJson([this.library, this.records])));
  }

  /** Everything, for a backup. Every file is checked on the way. */
  async contents() {
    const text = (value) => new TextEncoder().encode(value);
    const out = [
      { name: "README.txt", data: text(README) },
      { name: "settings.json", data: text(toJson(this.settings)) },
      { name: "library/library.json", data: text(toJson(this.library)) },
      ...this.records.map((r) => ({ name: `pedals/${r.file}`, data: text(toJson(r.record)) })),
    ];
    for (const f of this.library.files) out.push({ name: `library/files/${f.stored}`, data: await this.readFile(f.id) });
    return out;
  }
}

export async function isEmpty(dir) {
  for await (const name of dir.keys()) if (name.toLowerCase() !== "desktop.ini") return false;
  return true;
}
