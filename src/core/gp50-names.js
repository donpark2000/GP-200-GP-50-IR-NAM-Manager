// GP-50: the messages that read its IR and SnapTone names. READ ONLY.
//
//   frame   = [crc, total, index, len, ...payload], payload up to 19 bytes
//   crc     = CRC-8, poly 0x07, over the frame after the crc byte
//   on wire = F0, each byte as two nibbles (high first), F7
//   payload = [kind, function, ...]; kind 0x12 reads, 0x11 CHANGES the pedal
//
// The framing and CRC are ported from this project's sibling, the GP-200 &
// GP-50 Patch Manager, where they work on our pedal. Facts about the
// messages from drewmerc302/valeton-gp50 (MIT, (c) 2026 Andrew Mercurio) and
// grzmol/VLTN-Tone-Studio (GPL-3.0).

import { fromNibbles, NAME_LEN, readName, sameBytes, toHex, toNibbles, u16 } from "./bytes.js";

const KIND_READ = 0x12;
const FN = { settings: 0x10, irs: 0x20, snapTones: 0x24 };
export const IR_COUNT = 20;
export const SNAPTONE_COUNT = 80;
export const FIRST_USER_SNAPTONE = 50; // counted from 0; the ones before are factory

/** "GP-50", "GP-50 MIDI 1"; never GP-5, GP-500 or GP-200. */
export const isGp50Port = (name) => /GP-50(?!\d)/i.test(name ?? "");

export function crc8(bytes) {
  let c = 0;
  for (const b of bytes) {
    c ^= b;
    for (let i = 0; i < 8; i++) c = (c & 0x80 ? (c << 1) ^ 0x07 : c << 1) & 0xff;
  }
  return c;
}

export function buildFrame(total, index, payload) {
  const rest = [total, index, payload.length, ...payload];
  return Uint8Array.from([0xf0, ...toNibbles([crc8(rest), ...rest]), 0xf7]);
}

/** Throws, saying why, on anything but a whole, valid frame. */
export function parseFrame(msg) {
  if (msg[0] !== 0xf0 || msg[msg.length - 1] !== 0xf7) throw new Error("not a complete F0...F7 message");
  const f = fromNibbles(Array.from(msg).slice(1, -1));
  if (f.length < 4) throw new Error(`${f.length} bytes, expected at least 4`);
  const want = crc8(f.slice(1));
  if (f[0] !== want) throw new Error(`CRC 0x${toHex([f[0]])}, computed 0x${toHex([want])}`);
  const [, total, index, len, ...payload] = f;
  if (payload.length !== len) throw new Error(`length byte ${len}, payload ${payload.length}`);
  if (index >= total) throw new Error(`frame index ${index} of ${total}`);
  return { total, index, payload };
}

/** Everything this tool may ever send to a GP-50. */
export const REQUESTS = Object.freeze({
  settings: buildFrame(1, 0, [KIND_READ, FN.settings]),
  irs: buildFrame(1, 0, [KIND_READ, FN.irs]),
  snapTones: buildFrame(1, 0, [KIND_READ, FN.snapTones]),
});

export const mayBeSent = (msg) => Object.values(REQUESTS).some((r) => sameBytes(r, msg));

/**
 * Collects one reply. push() returns the whole reply (after its 2-byte echo)
 * once complete, "ignored" for a message that isn't part of it, else null.
 */
export function replyTo(what) {
  let total = null;
  let parts = [];
  return {
    push(msg) {
      const f = parseFrame(msg);
      if (f.index === 0) {
        if (f.payload[0] !== KIND_READ || f.payload[1] !== FN[what]) return "ignored";
        total = f.total;
        parts = [];
      } else if (f.total !== total) return "ignored"; // another program's reply
      parts[f.index] = f.payload;
      for (let i = 0; i < total; i++) if (!parts[i]) return null;
      return parts.flat().slice(2);
    },
    progress: () => (total === null ? "no reply" : `${Object.keys(parts).length} of ${total} frames`),
  };
}

/**
 * A names reply: one flag per place, then one 16-byte name per place. Flag 0
 * is loaded by the user; 1 is factory or empty.
 */
export function decodePlaces(kind, data) {
  const count = kind === "ir" ? IR_COUNT : SNAPTONE_COUNT;
  const want = count * (1 + NAME_LEN);
  if (data.length !== want) throw new Error(`the reply is ${data.length} bytes, expected ${want}`);
  return Array.from({ length: count }, (_, i) => {
    const name = readName(data, count + i * NAME_LEN);
    return { kind, number: i + 1, flag: data[i], name, state: stateOf(kind, i, data[i], name) };
  });
}

function stateOf(kind, i, flag, name) {
  if (flag === 0) return "loaded";
  if (flag !== 1) return "unexpected";
  if (kind === "snapTone" && i < FIRST_USER_SNAPTONE) return "factory";
  // As our pedal names them (firmware 1.1.0, 2026-12-23): SnapTone 51 is "Empty 1".
  return name === (kind === "ir" ? `User IR ${i + 1}` : `Empty ${i + 1 - FIRST_USER_SNAPTONE}`) ? "empty" : "unexpected";
}

/** The firmware version from the settings reply, or null: [a, b, u16 length, value] records, (1,1) holds it. */
export function decodeFirmware(data) {
  for (let i = 0; i + 4 <= data.length; i += 4 + u16(data, i + 2)) {
    if (data[i] === 1 && data[i + 1] === 1 && u16(data, i + 2) === 4 && i + 8 <= data.length) {
      return [data[i + 6], data[i + 5], data[i + 4]].join(".");
    }
  }
  return null;
}
