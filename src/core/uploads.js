// The messages that load an IR or a SnapTone onto a pedal. THESE CHANGE THE PEDAL.
//
// GP-50:  [11, 21 or 25], u32 0, u32 id + place, name[16], 48 zeros, data; cut
//         into frames of 19 bytes, each acknowledged with [14, function, 0].
// GP-200: record 0x100A or 0x1013 = u16 place, u16 0, u32 sum of the data,
//         name[16], data; cut into messages of 120 bytes; answered with record
//         0x100B or 0x1014 = u16 place, u16 status (1 = stored).
//
// Facts from the GP-50 firmware report, grzmol/VLTN-Tone-Studio and
// kabir0st/gp200-studio (both GPL-3.0), which agree with each other.

import { fromNibbles, NAME_LEN, toNibbles, u16, u32 } from "./bytes.js";
import { buildFrame, parseFrame } from "./gp50-names.js";
import { buildRecord, HEADER as GP200_HEADER } from "./gp200-names.js";
import { irProblem } from "./ir-convert.js";
import { nameProblem } from "./pedal-names.js";
import { snapToneProblem, SNAPTONE_SIZE } from "./snaptone-data.js";

/** The places a file can be loaded into on each pedal, counted from 1. */
export const LOAD_PLACES = Object.freeze({
  "GP-50": { ir: [1, 20], snapTone: [1, 80] },
  "GP-200": { ir: [1, 20], snapTone: [1, 10] },
});
/** The GP-50 comes with SnapTones in 1-50. Valeton's software can replace them (developer, 2026-12-25), so this app can too. */
export const isFactoryPlace = (pedal, kind, number) => pedal === "GP-50" && kind === "snapTone" && number <= 50;
export const isLoadPlace = (pedal, kind, number) => {
  const range = LOAD_PLACES[pedal]?.[kind];
  return !!range && Number.isInteger(number) && number >= range[0] && number <= range[1];
};

const GP50 = { ir: { fn: 0x21, id: 0x0a100000 }, snapTone: { fn: 0x25, id: 0x0f000000 } };
const GP50_CHUNK = 19;
const GP50_DATA_AT = 74;
const GP200 = { ir: { upload: 0x100a, result: 0x100b }, snapTone: { upload: 0x1013, result: 0x1014 } };
const GP200_CHUNK = 120; // makes 254-byte messages; browsers on Windows cut longer ones at 256 (gp200-studio)
const GP200_SNAPTONE_FIELD = 0x2000;
const GP200_DATA_AT = 28;

const le32 = (v) => [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, v >>> 24];
const nameField = (name) => Array.from({ length: NAME_LEN }, (_, i) => (i < name.length ? name.charCodeAt(i) : 0));
const byteSum = (bytes) => bytes.reduce((a, b) => (a + b) >>> 0, 0);
const pieces = (bytes, size) => Array.from({ length: Math.ceil(bytes.length / size) }, (_, i) => bytes.slice(i * size, (i + 1) * size));

/** Why this upload must not be sent, or null. */
export function uploadProblem(pedal, { kind, number, name, data }) {
  if (!isLoadPlace(pedal, kind, number)) return `not a place for files on the ${pedal}: ${kind} ${number}`;
  return nameProblem(pedal, name) ?? (kind === "ir" ? irProblem : snapToneProblem)(pedal, data);
}

/** All the messages for one upload, in order. Throws rather than build one that breaks a rule. */
export function buildUpload(pedal, item) {
  const problem = uploadProblem(pedal, item);
  if (problem) throw new Error(`Not sent: ${problem}`);
  const { kind, number, name, data } = item;
  if (pedal === "GP-50") {
    const { fn, id } = GP50[kind];
    const all = [0x11, fn, ...le32(0), ...le32(id + number - 1), ...nameField(name), ...new Array(48).fill(0), ...data];
    const parts = pieces(all, GP50_CHUNK);
    return parts.map((p, i) => buildFrame(parts.length, i, p));
  }
  const field = new Array(kind === "ir" ? data.length : GP200_SNAPTONE_FIELD).fill(0);
  data.forEach((b, i) => { field[i] = b; });
  const all = buildRecord(GP200[kind].upload, [number - 1, 0, 0, 0, ...le32(byteSum(field)), ...nameField(name), ...field]);
  return pieces(all, GP200_CHUNK).map((p, i) => Uint8Array.from([
    ...GP200_HEADER, 0x12, all.length & 0x7f, all.length >> 7, (i * GP200_CHUNK) & 0x7f, (i * GP200_CHUNK) >> 7, ...toNibbles(p), 0xf7,
  ]));
}

/**
 * Reads an upload's messages back into what they would do, checking everything
 * again. The sender refuses to send unless this gives what was asked for, so a
 * mistake in buildUpload can't reach a pedal; the fake pedals use it too.
 */
export function readUpload(pedal, messages) {
  const item = pedal === "GP-50" ? readGp50(messages) : readGp200(messages);
  const problem = uploadProblem(pedal, item);
  if (problem) throw new Error(problem);
  return item;
}

function text(bytes, at) {
  const field = bytes.slice(at, at + NAME_LEN);
  const end = field.indexOf(0);
  if (end < 0 || field.slice(end).some(Boolean)) throw new Error("the name field isn't filled as expected");
  return String.fromCharCode(...field.slice(0, end));
}

function readGp50(messages) {
  const all = messages.flatMap((m, i) => {
    const f = parseFrame(m);
    if (f.index !== i || f.total !== messages.length) throw new Error(`frame ${f.index} of ${f.total} where ${i} of ${messages.length} belongs`);
    return f.payload;
  });
  const kind = Object.keys(GP50).find((k) => all[0] === 0x11 && all[1] === GP50[k].fn);
  if (!kind) throw new Error("not an upload");
  if (u32(all, 2) || all.slice(26, GP50_DATA_AT).some(Boolean)) throw new Error("something in the unused fields");
  return { kind, number: u32(all, 6) - GP50[kind].id + 1, name: text(all, 10), data: Uint8Array.from(all.slice(GP50_DATA_AT)) };
}

function readGp200(messages) {
  const all = [];
  let total = 0;
  for (const m of messages) {
    if (m.length > 256 || m[m.length - 1] !== 0xf7 || GP200_HEADER.some((b, i) => m[i] !== b) || m[8] !== 0x12) throw new Error("not an upload message");
    total = m[9] | (m[10] << 7);
    if ((m[11] | (m[12] << 7)) !== all.length) throw new Error("a message out of order");
    all.push(...fromNibbles(Array.from(m).slice(13, -1)));
  }
  if (all.length !== total || u16(all, 2) !== total - 4) throw new Error(`${all.length} bytes, it says ${total}`);
  const kind = Object.keys(GP200).find((k) => u16(all, 0) === GP200[k].upload);
  if (!kind) throw new Error("not an upload");
  const field = all.slice(GP200_DATA_AT);
  if (u16(all, 6) || u32(all, 8) !== byteSum(field)) throw new Error("wrong sum");
  const size = kind === "ir" ? field.length : SNAPTONE_SIZE["GP-200"];
  if (kind === "snapTone" && (field.length !== GP200_SNAPTONE_FIELD || field.slice(size).some(Boolean))) throw new Error("wrong SnapTone field");
  return { kind, number: u16(all, 4) + 1, name: text(all, 12), data: Uint8Array.from(field.slice(0, size)) };
}

/** The GP-50's answer to one frame: true = accepted, false = refused, null = some other message. */
export function gp50Ack(msg) {
  let f;
  try { f = parseFrame(msg); } catch { return null; }
  return f.payload[0] === 0x14 ? f.payload[2] === 0 : null;
}

/** The GP-200's answer to a whole upload: its status (1 = stored), or null = some other message. */
export function gp200Result(kind, number, msg) {
  const m = Array.from(msg);
  if (m.length < 22 || GP200_HEADER.some((b, i) => m[i] !== b) || m[8] !== 0x12) return null;
  let r;
  try { r = fromNibbles(m.slice(13, -1)); } catch { return null; }
  return u16(r, 0) === GP200[kind].result && u16(r, 4) === number - 1 ? u16(r, 6) : null;
}
