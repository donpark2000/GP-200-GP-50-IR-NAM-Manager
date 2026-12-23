import { buildSnapToneData } from "../src/core/snaptone-data.js";
import { Logger } from "../src/core/log.js";

export const FAST = { ackMs: 60, gapMs: 0, resultMs: 60, settleMs: 0 };
export const FAST_READ = { timeoutMs: 60, gapMs: 0, quietMs: 5 };
export const quietLog = () => new Logger();

/** A small WAV: 24-bit, one falling click. */
export function wavFile({ rate = 44100, channels = 1, bits = 24, frames = 2000, at = (i) => 0.8 * Math.exp(-i / 50) } = {}) {
  const bytes = bits / 8;
  const out = new Uint8Array(44 + frames * channels * bytes);
  const v = new DataView(out.buffer);
  const tag = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  tag(0, "RIFF"); v.setUint32(4, out.length - 8, true); tag(8, "WAVEfmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, channels, true); v.setUint32(24, rate, true);
  v.setUint32(28, rate * channels * bytes, true); v.setUint16(32, channels * bytes, true); v.setUint16(34, bits, true);
  tag(36, "data"); v.setUint32(40, out.length - 44, true);
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < channels; c++) {
      const s = Math.round((c ? -1 : 1) * at(i) * 2 ** (bits - 1));
      for (let b = 0; b < bytes; b++) v.setUint8(44 + (i * channels + c) * bytes + b, (s >> (8 * b)) & 0xff);
    }
  }
  return out;
}

export function snapTone(pedal, tone = 1) {
  const same = { b0: 1, b1: 0, b2: 0, a1: 0, a2: 0 };
  return buildSnapToneData(pedal, {
    biquadA: same, biquadB: same, curve: [1, 1, 1, tone],
    arr1: Float32Array.of(1), arr2: Float32Array.from({ length: pedal === "GP-50" ? 512 : 1024 }, (_, i) => tone / (i + 1)),
  });
}
