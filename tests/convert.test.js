// The converter as a whole, on a tiny made-up NAM (a real one takes 40 s; that
// was run by hand, journal 2026-12-23).
import assert from "node:assert/strict";
import test from "node:test";
import { NAM_CONVERTER } from "../src/core/converters.js";
import { readFileSync } from "node:fs";
import { fitSnapToneToTarget } from "../src/vendor/gp200-studio/snaptone/fit.js";
import { DEFAULT_HYPOTHESIS } from "../src/vendor/gp200-studio/snaptone/hypothesis.js";
import { readNam } from "../src/core/nam-convert.js";
import { buildSnapToneData, LONG_FILTER, snapToneProblem } from "../src/core/snaptone-data.js";

test("fitting a simple overdrive gives data each pedal takes, close to the original", () => {
  const drive = { sampleRate: 44100, render: (x) => Float32Array.from(x, (v) => 0.3 * Math.tanh(4 * v)) };
  for (const pedal of ["GP-50", "GP-200"]) {
    const { params, report } = fitSnapToneToTarget(drive, DEFAULT_HYPOTHESIS, { arr2Taps: LONG_FILTER[pedal], maxEvals: 12, preEqEvals: 0 });
    assert.equal(params.arr2.length, LONG_FILTER[pedal]);
    assert.equal(snapToneProblem(pedal, buildSnapToneData(pedal, params)), null);
    assert.ok(report.trainEsrDb < -10, `${pedal}: ${report.trainEsrDb}`);
  }
});

test("files that aren't usable NAMs say why", () => {
  assert.throws(() => readNam("hello"), /NAM|JSON/i);
  assert.throws(() => readNam('{"version":"0.5.4","architecture":"LSTM","config":{},"weights":[]}'), /./);
});

test("the converter named in records is the one in src/vendor", () => {
  const head = readFileSync(new URL("../src/vendor/gp200-studio/snaptone/fit.js", import.meta.url), "utf8").slice(0, 200);
  assert.ok(head.includes(NAM_CONVERTER.split(" ")[1]), head);
});
