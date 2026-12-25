// The converter as a whole, on a tiny made-up NAM (a real one takes 40 s; that
// was run by hand, journal 2026-12-23).
import assert from "node:assert/strict";
import test from "node:test";
import { NAM_CONVERTER } from "../src/core/converters.js";
import { readFileSync } from "node:fs";
import { fitSnapToneToTarget } from "../src/vendor/gp200-studio/snaptone/fit.js";
import { DEFAULT_HYPOTHESIS } from "../src/vendor/gp200-studio/snaptone/hypothesis.js";
import { convertIr, irProblem } from "../src/core/ir-convert.js";
import { resultProblem } from "../src/core/nam-convert.js";
import { readNam } from "../src/core/nam-read.js";
import { buildSnapToneData, LONG_FILTER, snapToneProblem } from "../src/core/snaptone-data.js";
import { wavFile } from "./helpers.js";

test("fitting a simple overdrive gives data each pedal takes, close to the original", () => {
  const drive = { sampleRate: 44100, render: (x) => Float32Array.from(x, (v) => 0.3 * Math.tanh(4 * v)) };
  for (const pedal of ["GP-50", "GP-200"]) {
    const { params, report } = fitSnapToneToTarget(drive, DEFAULT_HYPOTHESIS, { arr2Taps: LONG_FILTER[pedal], maxEvals: 12, preEqEvals: 0 });
    assert.equal(params.arr2.length, LONG_FILTER[pedal]);
    assert.equal(snapToneProblem(pedal, buildSnapToneData(pedal, params)), null);
    assert.ok(report.trainEsrDb < -10, `${pedal}: ${report.trainEsrDb}`);
  }
});

/** The smallest NAM the reader takes: one channel, one layer. */
const tinyNam = (over = {}) => ({
  version: "0.5.4", architecture: "WaveNet", sample_rate: 48000, weights: Array(10).fill(0.1),
  config: { head: null, head_scale: 1, layers: [{ input_size: 1, condition_size: 1, head_size: 1, channels: 1, kernel_size: 3, dilations: [1], activation: "Tanh", gated: false, head_bias: false }] },
  ...over,
});

test("NAM files that can't be used say why, in plain words", () => {
  const good = JSON.stringify(tinyNam());
  assert.equal(readNam(good).info.sampleRate, 48000);
  const cases = [
    [good.slice(0, 100), /damaged or cut short/], ["{}", /isn't a NAM file/], ['{"name":"x"}', /isn't a NAM file/],
    [{ architecture: "LSTM" }, /isn't supported \(LSTM\)/], [{ version: "0.9.0" }, /NAM 0\.9\.0 files can't be used/], [{ weights: [0.1] }, /1 weights where/],
    [{ weights: Array(10).fill(null) }, /not a number/], [{ config: undefined }, /no configuration/], [{ sample_rate: 7 }, /sample rate \(7\)/], [{ sample_rate: 1e9 }, /sample rate/],
  ];
  for (const [bad, why] of cases) {
    assert.throws(() => readNam(typeof bad === "string" ? bad : JSON.stringify(tinyNam(bad))), (e) => {
      assert.match(e.message, why);
      assert.doesNotMatch(e.message, /render|JSON/);
      return true;
    });
  }
});

test("a silent or absurdly loud result is refused; real ones, even poor matches, aren't", () => {
  const report = (gain) => fitSnapToneToTarget({ sampleRate: 44100, render: (x) => Float32Array.from(x, (v) => gain * Math.tanh(4 * v)) },
    DEFAULT_HYPOTHESIS, { arr2Taps: 512, maxEvals: 4, preEqEvals: 0 }).report;
  assert.match(resultProblem(report(0)), /no sound/);
  assert.match(resultProblem(report(300)), /too loud/);
  assert.equal(resultProblem(report(0.3)), null);
  assert.equal(resultProblem({ maxTarget: 1, maxOutput: 1.6 }), null); // the loudest real one measured
  assert.match(resultProblem({ maxTarget: NaN, maxOutput: NaN }), /./);
});

test("WAV files that can't be used say why; the rest give data the pedal takes", () => {
  const edit = (f, bytes = wavFile()) => { f(new DataView(bytes.buffer)); return bytes; };
  const bad = [
    [wavFile().slice(0, 30), /damaged or cut short/], [wavFile().slice(0, 44), /no audio/], [wavFile().slice(0, 344), /cut short/],
    [edit((v) => v.setUint16(34, 8, true)), /isn't supported.*Use a 16/], [edit((v) => v.setUint16(20, 0x55, true)), /isn't supported/],
    [edit((v) => v.setUint16(22, 0, true)), /damaged/], [edit((v) => v.setUint32(24, 1, true)), /damaged/], [wavFile({ at: () => 0 }), /silent/],
    [edit((v) => { v.setUint16(20, 3, true); v.setFloat32(48, NaN, true); }, wavFile({ bits: 32 })), /damaged/],
  ];
  const good = [
    wavFile(), wavFile({ frames: 100 }), wavFile({ rate: 96001, channels: 2 }), wavFile({ frames: 3000 }).slice(0, 44 + 2000 * 3), // cut after the part a pedal keeps
    edit((v) => v.setUint32(40, 0xffffffff, true)), // size never filled in
  ];
  for (const pedal of ["GP-50", "GP-200"]) {
    for (const [bytes, why] of bad) assert.throws(() => convertIr(pedal, bytes), why);
    for (const bytes of good) assert.equal(irProblem(pedal, convertIr(pedal, bytes).data), null);
  }
});

test("a WAV damaged anywhere is refused in plain words or gives data the pedal takes", () => {
  let seed = 7;
  const random = (n) => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) >> 8) % n;
  const counts = { taken: 0, refused: 0 };
  for (let i = 0; i < 3000; i++) {
    const bytes = wavFile({ frames: 300 }).slice(0, random(5) ? undefined : 12 + random(900));
    for (let k = 0; k <= random(3); k++) if (bytes.length > 12) bytes[12 + random(Math.min(bytes.length, 60) - 12)] = random(256);
    try {
      assert.equal(irProblem("GP-50", convertIr("GP-50", bytes).data), null);
      counts.taken++;
    } catch (e) {
      assert.match(e.message, /^This (WAV file|kind of WAV|IR) /);
      counts.refused++;
    }
  }
  assert.ok(counts.taken > 500 && counts.refused > 500, JSON.stringify(counts));
});

test("the converter named in records is the one in src/vendor", () => {
  const head = readFileSync(new URL("../src/vendor/gp200-studio/snaptone/fit.js", import.meta.url), "utf8").slice(0, 200);
  assert.ok(head.includes(NAM_CONVERTER.split(" ")[1]), head);
});

test("IR: a song isn't one; a long reverb still is", () => {
  const long = (seconds) => wavFile({ rate: 8000, bits: 16, frames: 8000 * seconds });
  assert.throws(() => convertIr("GP-50", long(120)), /isn't an IR: it's 120 seconds long/);
  assert.throws(() => convertIr("GP-200", long(11)), /isn't an IR/);
  assert.equal(convertIr("GP-200", long(10)).data.length, 4096);
});
