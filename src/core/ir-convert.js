// WAV file -> the IR data a pedal stores: the first channel at 44.1 kHz, its
// first 512 (GP-50) or 1,024 (GP-200) samples as 24-bit values in 32-bit words.
// What the pedals take: facts from grzmol/VLTN-Tone-Studio and kabir0st/
// gp200-studio (both GPL-3.0). The WAV reading here is ours.

import { resample } from "../vendor/gp200-studio/snaptone/resample.js";

export const IR_SAMPLES = Object.freeze({ "GP-50": 512, "GP-200": 1024 });
export const IR_RATE = 44100;
/** A cabinet IR is usually under a second, a long room or reverb one a few. Anything longer is a recording of something else. */
export const IR_MAX_SECONDS = 10;
/** Saved with each upload. Change it when results change. */
export const IR_CONVERTER = "own, version 1";
const PCM = 1, FLOAT = 3, EXTENSIBLE = 0xfffe;
const MAX_24 = 0x7fffff;

/** The first channel as numbers from -1 to 1, and what the file is. */
export function readWav(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (at) => String.fromCharCode(...bytes.subarray(at, at + 4));
  if (bytes.length < 12 || tag(0) !== "RIFF" || tag(8) !== "WAVE") throw new Error("This isn't a WAV file.");
  let format = null;
  let data = null;
  for (let at = 12; at + 8 <= bytes.length && !(format && data);) {
    const size = view.getUint32(at + 4, true);
    const body = at + 8;
    if (tag(at) === "fmt " && size >= 16 && body + size <= bytes.length) {
      let code = view.getUint16(body, true);
      if (code === EXTENSIBLE && size >= 40) code = view.getUint16(body + 24, true);
      format = { code, channels: view.getUint16(body + 2, true), rate: view.getUint32(body + 4, true), bits: view.getUint16(body + 14, true) };
    } else if (tag(at) === "data") {
      const here = bytes.length - body;
      // Programs that can't go back to fill in the size leave it at the maximum.
      data = { at: body, size: Math.min(size, here), cut: size > here && size < 0x7ffff000 };
    }
    at = body + size + (size & 1);
  }
  if (!format || !data) throw new Error("This WAV file is damaged or cut short.");
  const { code, channels, rate, bits } = format;
  const read = {
    [`${PCM} 16`]: (o) => view.getInt16(o, true) / 0x8000,
    [`${PCM} 24`]: (o) => ((view.getInt16(o + 1, true) << 8) | view.getUint8(o)) / 0x800000,
    [`${PCM} 32`]: (o) => view.getInt32(o, true) / 0x80000000,
    [`${FLOAT} 32`]: (o) => view.getFloat32(o, true),
    [`${FLOAT} 64`]: (o) => view.getFloat64(o, true),
  }[`${code} ${bits}`];
  if (!read) throw new Error(`This kind of WAV isn't supported (type ${code}, ${bits}-bit). Use a 16, 24 or 32-bit one.`);
  if (!channels || rate < 8000 || rate > 384000) throw new Error("This WAV file is damaged.");
  const step = channels * bits / 8;
  const samples = Float32Array.from({ length: Math.floor(data.size / step) }, (_, i) => read(data.at + i * step));
  if (!samples.length) throw new Error("This WAV file has no audio.");
  if (!samples.every(Number.isFinite)) throw new Error("This WAV file is damaged.");
  return { samples, channels, rate, bits, cut: data.cut };
}

export function convertIr(pedal, bytes) {
  const count = IR_SAMPLES[pedal];
  const wav = readWav(bytes);
  const seconds = wav.samples.length / wav.rate;
  if (seconds > IR_MAX_SECONDS) throw new Error(`This WAV isn't an IR: it's ${Math.round(seconds)} seconds long, and an IR is usually under one.`);
  // Only the start is kept, so only the start is resampled (with room for the filter's tail).
  const wanted = Math.ceil((count + 256) * wav.rate / IR_RATE);
  if (wav.cut && wav.samples.length < wanted) throw new Error("This WAV file is cut short.");
  const start = wav.samples.subarray(0, wanted);
  const at44 = wav.rate === IR_RATE ? start : resample(start, wav.rate, IR_RATE);
  const data = new Uint8Array(count * 4);
  const view = new DataView(data.buffer);
  let clipped = 0;
  let peak = 0;
  for (let i = 0; i < Math.min(count, at44.length); i++) {
    const v = Math.round(at44[i] * 0x800000);
    const kept = Math.max(-MAX_24 - 1, Math.min(MAX_24, v));
    if (kept !== v) clipped++;
    peak = Math.max(peak, Math.abs(kept));
    view.setInt32(i * 4, kept, true);
  }
  if (!peak) throw new Error("This IR is silent.");
  return { data, info: { rate: wav.rate, bits: wav.bits, channels: wav.channels, ms: seconds * 1000, keptMs: count / IR_RATE * 1000, clipped } };
}

/** Why this can't be sent to the pedal, or null. */
export function irProblem(pedal, data) {
  if (data.length !== IR_SAMPLES[pedal] * 4) return `${data.length} bytes, expected ${IR_SAMPLES[pedal] * 4}`;
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  for (let o = 0; o < data.length; o += 4) {
    const v = view.getInt32(o, true);
    if (v > MAX_24 || v < -MAX_24 - 1) return "a sample is over 24 bits";
  }
  return null;
}
