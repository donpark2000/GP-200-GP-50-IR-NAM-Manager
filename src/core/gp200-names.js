// GP-200: the messages that read its IR and SnapTone names. READ ONLY.
//
//   message = header(8), cmd, total(2 x 7 bits), offset(2 x 7 bits), nibbles, F7
//   cmd     = 0x11 asks, 0x12 CHANGES the pedal (and is also how it replies)
//   content = records of [u16 type, u16 length, data]
//
// Facts from kabir0st/gp200-studio (GPL-3.0, Kabir S. Tamari), who worked the
// format out, and grzmol/VLTN-Tone-Studio (GPL-3.0). The two connect messages
// are the ones the GP-200 & GP-50 Patch Manager sends to our pedal.

import { fromNibbles, NAME_LEN, readName, sameBytes, toNibbles, u16, u32 } from "./bytes.js";

export const HEADER = [0xf0, 0x21, 0x25, 0x7e, 0x47, 0x50, 0x2d, 0x32];
const ASK = 0x11;
const REPLY = 0x12;
const TYPE = { ir: 0x1009, snapTone: 0x1012, identity: 0x2001 };
export const COUNTS = Object.freeze({ ir: 20, snapTone: 10 });
export const MODELS = Object.freeze({ 2: "GP-200", 3: "GP-200LT", 4: "GP-200JR" });

export const isGp200Port = (name) => /gp[\s_-]?200/i.test(name ?? "");

export const buildRecord = (type, data) => [type & 0xff, type >> 8, data.length & 0xff, data.length >> 8, ...data];

export function buildMessage(cmd, content) {
  return Uint8Array.from([...HEADER, cmd, content.length & 0x7f, content.length >> 7, 0, 0, ...toNibbles(content), 0xf7]);
}

const askName = (kind, i) => buildMessage(ASK, buildRecord(TYPE[kind], [i, 0, 1, 0, ...new Array(20).fill(0)]));

/** Everything this tool may ever send to a GP-200. */
export const REQUESTS = Object.freeze({
  identity: buildMessage(ASK, buildRecord(TYPE.identity, [])),
  editorMode: Uint8Array.from([...HEADER, ASK, 0x12, 0, 0, 0, 0xf7]),
  ir: Array.from({ length: COUNTS.ir }, (_, i) => askName("ir", i)),
  snapTone: Array.from({ length: COUNTS.snapTone }, (_, i) => askName("snapTone", i)),
});

export const mayBeSent = (msg) => Object.values(REQUESTS).flat().some((r) => sameBytes(r, msg));

/** The one record in a single-message reply, or null if it's some other message. */
function parseReply(msg) {
  const m = Array.from(msg);
  if (m.length < 14 || !sameBytes(m.slice(0, 8), HEADER) || m[8] !== REPLY || m[11] || m[12]) return null;
  if (m[m.length - 1] !== 0xf7) throw new Error("the reply has no end mark");
  const content = fromNibbles(m.slice(13, -1));
  return { type: u16(content, 0), total: m[9] | (m[10] << 7), content };
}

/** Collects one reply, always a single message. @param {number} [place] counted from 0 */
export function replyTo(what, place) {
  return {
    push(msg) {
      const r = parseReply(msg);
      if (!r || r.type !== TYPE[what]) return "ignored";
      const want = what === "identity" ? 4 : 8 + NAME_LEN;
      const len = u16(r.content, 2);
      if (r.total !== want + 4 || r.content.length !== want + 4 || len !== want) {
        throw new Error(`the reply holds ${r.content.length} bytes (it says ${r.total}, record ${len}), expected ${want + 4}`);
      }
      const data = r.content.slice(4);
      if (what !== "identity" && u16(data, 0) !== place) return "ignored"; // a late reply about another place
      return data;
    },
    progress: () => "no reply",
  };
}

export const decodeModel = (data) => MODELS[u16(data, 2)] ?? `unknown (type ${u16(data, 2)})`;

/** Flag 0 is loaded, 1 is empty. `sum` is where an upload carries its checksum. */
export function decodePlace(kind, data) {
  const flag = u16(data, 2);
  return {
    kind, number: u16(data, 0) + 1, flag, name: readName(data, 8), sum: u32(data, 4),
    state: flag === 0 ? "loaded" : flag === 1 ? "empty" : "unexpected",
  };
}
