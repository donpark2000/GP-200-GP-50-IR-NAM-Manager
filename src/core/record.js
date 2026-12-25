// What we believe is on one physical pedal, and how that compares with what the
// pedal says. No storage and no screens here.
//
// { format, model, name, places: { "ir 5": { entries: [...], ignored? } } }
// entry = { state: "loaded", file, fileName, name, date, by, converter } or
//         { state: "empty", date }. The last one is now; the others came before.
// `file` is the library file's checksum, or null when the contents are unknown.
// `isNew`: found on the pedal, and the user hasn't said yet what to do about it.

import { isFactoryPlace, LOAD_PLACES } from "./uploads.js";

export const newRecord = (model, name) => ({ format: 1, model, name, places: {} });
export const placeKey = (kind, number) => `${kind} ${number}`;

export function loadPlaces(model) {
  return Object.entries(LOAD_PLACES[model]).flatMap(([kind, [first, last]]) =>
    Array.from({ length: last - first + 1 }, (_, i) => ({ kind, number: first + i })));
}

export const entryNow = (record, kind, number) => record.places[placeKey(kind, number)]?.entries.at(-1) ?? null;

/** A copy of the record with a new "now" for one place. The same file loaded again only renews the last entry. */
export function withEntry(record, kind, number, entry) {
  const key = placeKey(kind, number);
  const past = record.places[key]?.entries ?? [];
  const last = past.at(-1);
  const same = last && ["state", "file", "name"].every((k) => last[k] === entry[k]);
  return { ...record, places: { ...record.places, [key]: { entries: [...(same ? past.slice(0, -1) : past), entry] } } };
}

/** A copy that no longer expects our file in a place: it holds something other software loaded, known only by name. */
export const withTheirs = (record, kind, number, name, date) =>
  withEntry(record, kind, number, { state: "loaded", file: null, fileName: null, name, date, by: "unknown", converter: null });

/**
 * A copy with every file the pedal has where nothing was on record, by name and
 * marked new. Then it's known if it later changes or is deleted. Gives the same
 * record back if there's nothing to add.
 */
export function withNew(record, read, date) {
  for (const { kind, number, pedal, entry, status } of compare(record, read)) {
    if (status !== "new" && !(status === "different" && entry.isNew)) continue;
    if (entry?.isNew && entry.name === pedal.name) continue;
    const key = placeKey(kind, number);
    const past = record.places[key]?.entries ?? [];
    const added = { state: "loaded", file: null, fileName: null, name: pedal.name, date, by: "unknown", converter: null, isNew: true };
    record = { ...record, places: { ...record.places, [key]: { entries: [...(entry?.isNew ? past.slice(0, -1) : past), added] } } };
  }
  return record;
}

/** A copy that says which library file a place's file is. That's the same load, now known, so a name-only entry is replaced. */
export function withIdentity(record, kind, number, { file, name, date }) {
  const key = placeKey(kind, number);
  const past = record.places[key]?.entries ?? [];
  const last = past.at(-1);
  const known = last?.state === "loaded" && last.file === null && last.name === name ? past.slice(0, -1) : past;
  return withEntry({ ...record, places: { ...record.places, [key]: { entries: known } } }, kind, number,
    { state: "loaded", file: file.id, fileName: file.name, name, date, by: "other software, as told by the user", converter: null });
}

/** A copy that stops pointing out what this place shows now, until it shows something else. */
export function withIgnored(record, kind, number, { state, name }) {
  const key = placeKey(kind, number);
  return { ...record, places: { ...record.places, [key]: { entries: [], ...record.places[key], ignored: { state, name } } } };
}

/** The statuses that need the user: the pedal and the record differ (developer, 2026-12-25). */
export const PROBLEMS = Object.freeze(["new", "different", "missing"]);

function statusOf(entry, onPedal, factoryPlace) {
  const known = entry?.state === "loaded";
  if (!onPedal) return known ? "recorded" : factoryPlace ? "factory" : "empty";
  if (onPedal.state === "loaded") {
    if (!known) return "new";
    if (entry.name !== onPedal.name) return "different";
    return entry.isNew ? "new" : entry.file === null ? "other" : "match";
  }
  if (["empty", "factory"].includes(onPedal.state)) return known ? "missing" : onPedal.state;
  return "unexpected";
}

/** One row per place a file can go. `read` is a full read of the pedal, or null when it isn't connected. */
export function compare(record, read) {
  const onPedal = new Map((read?.places ?? []).map((p) => [placeKey(p.kind, p.number), p]));
  return loadPlaces(record.model).map(({ kind, number }) => {
    const key = placeKey(kind, number);
    const pedal = onPedal.get(key) ?? null;
    const saved = record.places[key];
    const entry = saved?.entries.at(-1) ?? null;
    const status = statusOf(entry, pedal, isFactoryPlace(record.model, kind, number));
    const ignored = PROBLEMS.includes(status) && saved?.ignored?.state === pedal.state && saved.ignored.name === pedal.name;
    return { kind, number, pedal, entry, before: (saved?.entries ?? []).slice(0, -1).reverse(), status: ignored ? "ignored" : status };
  });
}

/** Which of the records for this model fits the pedal best: names that agree, less those that don't. */
export function bestRecord(records, read) {
  const points = ({ status, entry, pedal }) => {
    if (pedal?.state === "loaded" && entry?.state === "loaded" && entry.name === pedal.name) return 1;
    return PROBLEMS.includes(status) ? -1 : 0;
  };
  const score = (r) => compare(r, read).reduce((n, row) => n + points(row), 0);
  return records.reduce((best, r) => (!best || score(r) > score(best) ? r : best), null);
}

/** Where a library file is on record: now, or only in the past. */
export function usesOf(records, file) {
  const uses = { now: [], before: [] };
  for (const record of records) {
    for (const [key, { entries }] of Object.entries(record.places)) {
      const [kind, number] = key.split(" ");
      const use = { record, kind, number: Number(number) };
      if (entries.at(-1)?.file === file) uses.now.push(use);
      else if (entries.some((e) => e.file === file)) uses.before.push(use);
    }
  }
  return uses;
}
