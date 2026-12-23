// Backups: the whole data folder as one zip in a second folder, the last five
// kept (DESIGN.md, "Backups").

import { isEmpty, sha256, Store, writeFile } from "./store.js";
import { readZip } from "./unzip.js";
import { createZip } from "./zip.js";

export const KEEP = 5;
const NAME = /^IR and NAM backup \d{4}-\d\d-\d\d \d{6}(-\d+)?\.zip$/;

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

export const needsBackup = async (store) =>
  store.library.files.length + store.records.length > 0 && store.settings.lastBackup?.fingerprint !== (await store.fingerprint());

/** Makes one. Throws, with older backups untouched, if any file is missing or changed. */
export async function backUp(store, dir, now = new Date()) {
  const problem = await backupFolderProblem(store.dir, dir);
  if (problem) throw new Error(problem);
  const { problems } = await store.checkLinks();
  if (problems.length) throw new Error(problems[0]);
  const contents = await store.contents();
  const old = [];
  for await (const n of dir.keys()) if (NAME.test(n)) old.push(n);
  const name = backupName(now, new Set(old));
  const zip = createZip(contents, now);
  await writeFile(dir, name, zip);
  const written = await (await (await dir.getFileHandle(name)).getFile()).arrayBuffer();
  if ((await sha256(new Uint8Array(written))) !== (await sha256(zip))) throw new Error("The backup didn't read back correctly.");
  for (const n of [...old, name].sort().slice(0, -KEEP)) await dir.removeEntry(n);
  await store.saveSettings({ lastBackup: { date: now.toISOString(), name, fingerprint: await store.fingerprint() } });
  return { name, files: contents.length, bytes: zip.length };
}

/** Puts a backup into an empty folder. Everything is checked before anything is written. */
export async function restore(zipBytes, dir) {
  if (!(await isEmpty(dir))) throw new Error("Restore needs an empty folder.");
  const files = await readZip(zipBytes);
  const json = (name) => {
    if (!files.has(name)) throw new Error("This isn't one of this app's backups.");
    return JSON.parse(new TextDecoder().decode(files.get(name)));
  };
  json("settings.json");
  for (const f of json("library/library.json").files) {
    const data = files.get(`library/files/${f.stored}`);
    if (!data || (await sha256(data)) !== f.id) throw new Error(`“${f.stored}” is missing or damaged in this backup. Nothing was restored.`);
  }
  for (const [path, data] of files) {
    const parts = path.split("/");
    const name = parts.pop();
    if (!name || parts.includes("..")) continue;
    let at = dir;
    for (const p of parts) at = await at.getDirectoryHandle(p, { create: true });
    if (name !== "settings.json") await writeFile(at, name, data);
  }
  await writeFile(dir, "settings.json", files.get("settings.json")); // last: a half-done restore isn't taken for a data folder
  return Store.open(dir);
}
