// Reads every IR and SnapTone name from a pedal, and compares two reads.

import * as gp50 from "./gp50-names.js";
import * as gp200 from "./gp200-names.js";
import { Reader } from "./reader.js";

export const PEDALS = Object.freeze({
  "GP-50": { isPort: gp50.isGp50Port, mayBeSent: gp50.mayBeSent, read: readGp50, total: gp50.IR_COUNT + gp50.SNAPTONE_COUNT },
  "GP-200": { isPort: gp200.isGp200Port, mayBeSent: gp200.mayBeSent, read: readGp200, total: gp200.COUNTS.ir + gp200.COUNTS.snapTone },
});

async function readGp50(reader, places) {
  const ask = (what, title) => reader.ask(title, gp50.REQUESTS[what], () => gp50.replyTo(what));
  const firmware = gp50.decodeFirmware(await ask("settings", "GP-50 settings"));
  places.push(...gp50.decodePlaces("ir", await ask("irs", "User IR names")));
  places.push(...gp50.decodePlaces("snapTone", await ask("snapTones", "SnapTone names")));
  return `GP-50, firmware ${firmware ?? "not found in the settings"}`;
}

async function readGp200(reader, places) {
  const model = gp200.decodeModel(await reader.ask("GP-200 identity", gp200.REQUESTS.identity, () => gp200.replyTo("identity")));
  if (model !== "GP-200") { // a GP-200LT or GP-200JR has the same kind of port name, and loading onto one was never tried (developer, 2026-12-28)
    throw Object.assign(new Error(`This is ${Object.values(gp200.MODELS).includes(model) ? `a ${model}` : `another model, ${model}`}. The app only supports the GP-200 and GP-50.`), { unsupported: true });
  }
  reader.send(gp200.REQUESTS.editorMode); // as the Patch Manager does on connecting
  if (reader.timing.gapMs) await new Promise((r) => setTimeout(r, reader.timing.gapMs * 2));
  for (const kind of ["ir", "snapTone"]) {
    for (const [i, msg] of gp200.REQUESTS[kind].entries()) {
      places.push(gp200.decodePlace(kind, await reader.ask(placeLabel("GP-200", { kind, number: i + 1 }), msg, () => gp200.replyTo(kind, i))));
    }
  }
  return model;
}

/** The GP-200's SnapTones 6-10 play in DST, and Valeton's software numbers those from 1 again (seen 2026-12-24). */
export const isDst = (pedal, { kind, number }) => pedal === "GP-200" && kind === "snapTone" && number > 5;
/** The number to show. Records and messages keep 1-10. */
export const placeNumber = (pedal, place) => (isDst(pedal, place) ? place.number - 5 : place.number);
export const placeLabel = (pedal, place) =>
  `${isDst(pedal, place) ? "DST " : ""}${place.kind === "ir" ? "User IR" : "SnapTone"} ${placeNumber(pedal, place)}`;

const describe = (pedal, p) => `${placeLabel(pedal, p)}: ${p.state}, flag ${p.flag}, "${p.name}"${p.sum === undefined ? "" : `, sum ${p.sum}`}`;

/**
 * One full read. Never throws for a pedal problem: places not read are simply
 * missing, and `error` says why, so "no answer" can't look like "empty".
 * `unsupported`: it answered, but it's a model the app doesn't load onto.
 */
export async function readNames(pedal, { input, output, log, timing }) {
  const { mayBeSent, read, total } = PEDALS[pedal];
  const reader = new Reader({ input, output, log, mayBeSent, timing });
  const places = [];
  const t0 = performance.now();
  let device = null;
  let error = null;
  let unsupported = false;
  log.info(`${pedal}: reading ${total} places`);
  try {
    device = await read(reader, places);
  } catch (e) {
    error = e.message;
    unsupported = e.unsupported === true;
    log.error(`${pedal}: stopped. ${error}`);
  } finally {
    reader.close();
  }
  for (const p of places) log.info(`  ${describe(pedal, p)}`);
  const result = { pedal, device, places, total, error, unsupported, rereads: reader.rereads, ms: Math.round(performance.now() - t0) };
  log.info(`${pedal}: ${summary(result)}`);
  return result;
}

export function summary({ device, places, total, error, rereads, ms }) {
  const n = (state) => places.filter((p) => p.state === state).length;
  const parts = [`${places.length} of ${total} places read`, `${n("loaded")} loaded`, `${n("empty")} empty`];
  if (n("factory")) parts.push(`${n("factory")} factory`);
  if (n("unexpected")) parts.push(`${n("unexpected")} NOT AS EXPECTED`);
  parts.push(`${rereads} re-read${rereads === 1 ? "" : "s"}`, `${(ms / 1000).toFixed(1)} s`);
  return `${device ? `${device}. ` : ""}${parts.join(", ")}${error ? `. Stopped: ${error}` : ""}`;
}

/** What differs between two reads of one pedal, and how many places could be compared. */
export function compareReads(before, after) {
  const key = (p) => `${p.kind} ${p.number}`;
  const old = new Map(before.places.map((p) => [key(p), p]));
  const both = after.places.filter((p) => old.has(key(p)));
  const changes = both
    .map((p) => ({ before: old.get(key(p)), after: p }))
    .filter(({ before: a, after: b }) => a.flag !== b.flag || a.name !== b.name || a.sum !== b.sum);
  return { pedal: after.pedal, compared: both.length, total: after.total, changes };
}

export function describeComparison({ pedal, compared, total, changes }) {
  const head = `Compared with the read before: ${compared} of ${total} places compared, ${changes.length} changed`;
  return [head, ...changes.map(({ before, after }) => `  ${describe(pedal, before)}  ->  ${describe(pedal, after)}`)];
}
