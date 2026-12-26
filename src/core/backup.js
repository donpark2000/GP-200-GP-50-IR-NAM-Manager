// Backups: the whole data folder as one zip in a second folder, one a day, the
// last five days kept (DESIGN.md, "Backups").

import { FORMAT, isEmpty, sha256, Store, writeFile } from "./store.js";
import { readZip } from "./unzip.js";
import { createZip } from "./zip.js";

export const KEEP_DAYS = 5;
const NAME = /^IR and NAM backup (\d{4}-\d\d-\d\d) \d{6}(-\d+)?\.zip$/;
const dayOf = (name) => NAME.exec(name)[1];

function backupName(now, taken) {
  const p = (n) => String(n).padStart(2, "0");
  const base = `IR and NAM backup ${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())} ${p(now.getHours())}${p(now.getMinutes())}${p(now.getSeconds())}`;
  let name = `${base}.zip`;
  for (let n = 2; taken.has(name); n++) name = `${base}-${n}.zip`;
  return name;
}

/** Why this folder can't hold the backups, or null. */
export async function backupFolderProblem(dataDir, dir) {
  return (await dataDir.resolve(dir)) ? "Backups can't go in the data folder. Choose another one, best on another drive or in a synced folder." : null;
}

/** There's something to back up: a new data folder has nothing yet. */
export const hasData = (store) => store.library.files.length + store.records.length > 0;

export const needsBackup = async (store) =>
  hasData(store) && store.settings.lastBackup?.fingerprint !== (await store.fingerprint());

const fileIn = async (dir, name) => (await dir.getFileHandle(name)).getFile();

/**
 * Makes one. Throws, with older backups untouched, if any file is missing or changed.
 * It takes the place of the one made earlier the same day, but only if this data
 * folder made that one: another data folder may share the backup folder.
 * `notDeleted`: old backups that should have gone but couldn't be removed.
 */
export async function backUp(store, dir, now = new Date()) {
  const problem = await backupFolderProblem(store.dir, dir);
  if (problem) throw new Error(problem);
  const { problems } = await store.checkLinks();
  if (problems.length) throw new Error(problems[0]);
  const fingerprint = await store.fingerprint(); // before the contents: a change made meanwhile then counts as not backed up
  const contents = await store.contents();
  const old = [];
  for await (const n of dir.keys()) if (NAME.test(n)) old.push(n);
  const name = backupName(now, new Set(old));
  const zip = createZip(contents, now);
  try {
    await writeFile(dir, name, zip);
    if ((await sha256(new Uint8Array(await (await fileIn(dir, name)).arrayBuffer()))) !== (await sha256(zip))) throw new Error("The backup didn't read back correctly.");
  } catch (e) {
    await dir.removeEntry(name).catch(() => {}); // what's left of it must not look like a backup
    throw e;
  }
  const earlier = store.settings.lastBackup?.name;
  await store.saveSettings({ lastBackup: { date: now.toISOString(), name, fingerprint } });

  // Only now, with the new one safe, the ones it replaces.
  const cut = []; // left empty when the app was closed in the middle of a backup
  for (const n of old) if ((await fileIn(dir, n).catch(() => null))?.size === 0) cut.push(n);
  const good = old.filter((n) => !cut.includes(n) && !(n === earlier && dayOf(n) === dayOf(name)));
  const days = [...new Set([...good, name].map(dayOf))].sort().slice(-KEEP_DAYS);
  const notDeleted = [];
  for (const n of old) {
    if (good.includes(n) && days.includes(dayOf(n))) continue;
    await dir.removeEntry(n).catch(() => notDeleted.push(n));
  }
  return { name, files: contents.length, bytes: zip.length, notDeleted };
}

/** Puts a backup into an empty folder. Everything is checked before anything is written; a write that fails leaves the folder empty again. */
export async function restore(zipBytes, dir) {
  if (!(await isEmpty(dir))) throw new Error("Restore needs an empty folder.");
  const files = await readZip(zipBytes).catch((e) => {
    throw new Error("This file is damaged, or isn't a backup. Nothing was restored.", { cause: e });
  });
  const json = (name) => {
    if (!files.has(name)) throw new Error("This isn't one of this app's backups.");
    const value = JSON.parse(new TextDecoder().decode(files.get(name)));
    if (value.format > FORMAT) throw new Error("This backup was made by a newer version of this app. Nothing was restored.");
    return value;
  };
  json("settings.json");
  for (const name of files.keys()) if (/^pedals\/.*\.json$/.test(name)) json(name);
  for (const f of json("library/library.json").files) {
    const data = files.get(`library/files/${f.stored}`);
    if (!data || (await sha256(data)) !== f.id) throw new Error(`“${f.stored}” is missing or damaged in this backup. Nothing was restored.`);
  }
  const made = new Set();
  try {
    for (const [path, data] of files) {
      const parts = path.split("/");
      const name = parts.pop();
      if (!name || parts.includes("..") || path === "settings.json") continue;
      made.add(parts[0] ?? name);
      let at = dir;
      for (const p of parts) at = await at.getDirectoryHandle(p, { create: true });
      await writeFile(at, name, data);
    }
    made.add("settings.json");
    await writeFile(dir, "settings.json", files.get("settings.json")); // last: a half-done restore isn't taken for a data folder
  } catch (e) {
    for (const name of made) await dir.removeEntry(name, { recursive: true }).catch(() => {});
    throw new Error(`The backup couldn't be restored: ${e.message}`, { cause: e });
  }
  return Store.open(dir);
}
