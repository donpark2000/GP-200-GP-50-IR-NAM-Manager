// Remembers the two folders in the browser (IndexedDB can hold folder handles).
// The names start with this app's own prefix: other apps share the site (B8).

const DB = "ir-nam-manager";

function run(mode, use) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore("folders");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction("folders", mode);
      const req = use(tx.objectStore("folders"));
      tx.oncomplete = () => { open.result.close(); resolve(req.result ?? null); };
      tx.onerror = () => { open.result.close(); reject(tx.error); };
    };
  });
}

export const remembered = (which) => run("readonly", (s) => s.get(which));
export const remember = (which, handle) => run("readwrite", (s) => s.put(handle, which));

/** "granted", "prompt" or "denied"; asks the user only if `ask` (needs a click). */
export async function permission(handle, ask = false) {
  if (!handle.queryPermission) return "granted"; // the browser's own storage, in ?private
  const mode = { mode: "readwrite" };
  const now = await handle.queryPermission(mode);
  return now === "prompt" && ask ? handle.requestPermission(mode) : now;
}

/** Lets the user choose; null if they cancel. */
export async function chooseFolder(id) {
  try {
    return await window.showDirectoryPicker({ id, mode: "readwrite", startIn: "documents" });
  } catch (e) {
    if (e.name === "AbortError") return null;
    throw e;
  }
}
