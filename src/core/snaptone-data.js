// The SnapTone data each pedal takes ("VTSI"): one layout, two sizes.
// Layout facts from grzmol/VLTN-Tone-Studio and kabir0st/gp200-studio (both
// GPL-3.0). The filters are the same on both pedals; the long one holds 512
// values on the GP-50 and 1,024 on the GP-200.

import { buildSnapTone, crc16Modbus, SNAPTONE } from "../vendor/gp200-studio/snaptone/container.js";

const HEADER = SNAPTONE.HEADER_SIZE;
export const LONG_FILTER = Object.freeze({ "GP-50": 512, "GP-200": 1024 });
const sizeFor = (model) => HEADER + 4 * (SNAPTONE.ARR1_TAPS + LONG_FILTER[model]);
export const SNAPTONE_SIZE = Object.freeze({ "GP-50": sizeFor("GP-50"), "GP-200": sizeFor("GP-200") });

/** @param params the fitted filters and curve; arr2 no longer than the pedal's long filter */
export function buildSnapToneData(model, params) {
  const max = LONG_FILTER[model];
  if (params.arr2.length > max) throw new RangeError(`the long filter has ${params.arr2.length} values; the ${model} takes ${max}`);
  const out = buildSnapTone(params).slice(0, SNAPTONE_SIZE[model]);
  const view = new DataView(out.buffer);
  view.setUint32(4, out.length, true);
  view.setUint32(0x14, out.length - HEADER, true);
  const crc = crc16Modbus(out.subarray(12));
  out[8] = crc >> 8;
  out[9] = crc & 0xff;
  return out;
}

/** Why this can't be sent to the pedal, or null. */
export function snapToneProblem(model, data) {
  if (data.length !== SNAPTONE_SIZE[model]) return `${data.length} bytes, expected ${SNAPTONE_SIZE[model]}`;
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  if (view.getUint32(0, true) !== SNAPTONE.MAGIC) return "no VTSI mark";
  if (view.getUint32(4, true) !== data.length || view.getUint32(0x14, true) !== data.length - HEADER) return "wrong size inside";
  if (data[0x12] || data[0x13]) return "unknown type";
  const [at1, n1, at2, n2] = [0x78, 0x7c, 0x80, 0x84].map((o) => view.getUint32(o, true));
  if (at1 !== 0 || n1 !== SNAPTONE.ARR1_TAPS || at2 !== n1 || n2 < 1 || n2 > LONG_FILTER[model]) return "wrong filter lengths";
  for (let o = 0x18; o < 0x68; o += 8) if (!Number.isFinite(view.getFloat64(o, true))) return "a value isn't a number";
  for (let o = 0x68; o < 0x78; o += 4) if (!Number.isFinite(view.getFloat32(o, true))) return "a value isn't a number";
  for (let o = HEADER; o < data.length; o += 4) if (!Number.isFinite(view.getFloat32(o, true))) return "a value isn't a number";
  if (crc16Modbus(data.subarray(12)) !== ((data[8] << 8) | data[9])) return "checksum mismatch";
  return null;
}
