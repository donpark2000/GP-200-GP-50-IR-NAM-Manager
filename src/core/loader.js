// Loads a library file onto a pedal and records it: the one way the app does it.

import { IR_CONVERTER } from "./ir-convert.js";
import { NAM_CONVERTER } from "./converters.js";
import { placeLabel, readNames } from "./name-check.js";
import { entryNow, withEntry } from "./record.js";
import { upload } from "./uploader.js";

/** "ir", "snapTone" or null, from the file's own contents (rule B4: never its name). */
export function kindOfFile(bytes) {
  const start = new TextDecoder("latin1").decode(bytes.subarray(0, 64));
  if (start.startsWith("RIFF") && start.slice(8, 12) === "WAVE") return "ir";
  return /^(\xef\xbb\xbf)?\s*\{/.test(start) ? "snapTone" : null;
}

/**
 * @param item { kind, number, name, file: library id }
 * @param expected what the user was shown in that place: { state, name }
 * @param convert async (pedal, kind, bytes, onProgress) => the pedal's data
 * @returns {{ read, problem }} the pedal as it is now (null if unknown) and what went wrong (null if nothing)
 */
export async function loadFile({ store, slot, item, expected, ports, log, convert, timing, readTiming, onStage = () => {} }) {
  const pedal = slot.record.model;
  const file = store.fileById(item.file);
  const bytes = await store.readFile(item.file);
  if (file.kind !== item.kind) throw new Error("That file doesn't fit this kind of place.");
  onStage("Converting", 0);
  const data = await convert(pedal, item.kind, bytes, (f) => onStage("Converting", f));

  onStage("Checking the pedal", null);
  const before = await readNames(pedal, { ...ports, log, timing: readTiming });
  if (before.unsupported) return { read: null, problem: `${before.error} Nothing was loaded.` };
  if (before.error) return { read: null, problem: `The ${pedal} couldn't be read, so nothing was loaded. ${before.error}` };
  const now = before.places.find((p) => p.kind === item.kind && p.number === item.number);
  if (now.state !== expected.state || now.name !== expected.name) {
    return { read: before, problem: `${placeLabel(pedal, item)} has changed since you looked, so nothing was loaded. It now shows “${now.name}”.` };
  }

  onStage("Loading", 0);
  const result = await upload(pedal, { kind: item.kind, number: item.number, name: item.name, data }, before,
    { ...ports, log, timing, readTiming, onProgress: (f) => onStage("Loading", f) });
  let problem = result.problem;
  if (result.sent) {
    // The pedal took it: record that even if the check afterwards failed.
    const entry = {
      state: "loaded", file: file.id, fileName: file.name, name: item.name, date: new Date().toISOString(),
      by: "this app", converter: item.kind === "ir" ? IR_CONVERTER : NAM_CONVERTER,
    };
    try {
      await store.saveRecord(slot, withEntry(slot.record, item.kind, item.number, entry));
    } catch (e) {
      problem = `The file was loaded, but the record couldn't be saved: ${e.message}`;
      log.error(problem);
    }
  }
  return { read: result.after, problem };
}

/** Everything on record that the pedal doesn't show, ready to load again. */
export function toLoadAgain(rows, record, store) {
  return rows.filter((r) => ["missing", "different"].includes(r.status))
    .map((r) => ({ row: r, entry: entryNow(record, r.kind, r.number) }))
    .filter(({ entry }) => entry?.file && store.fileById(entry.file))
    .map(({ row, entry }) => ({ item: { kind: row.kind, number: row.number, name: entry.name, file: entry.file }, expected: { state: row.pedal.state, name: row.pedal.name } }));
}
