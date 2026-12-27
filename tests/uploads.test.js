import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { toHex } from "../src/core/bytes.js";
import { convertIr, readWav } from "../src/core/ir-convert.js";
import { readNames } from "../src/core/name-check.js";
import { freeName, nameFromFile, nameProblem } from "../src/core/pedal-names.js";
import { snapToneProblem } from "../src/core/snaptone-data.js";
import { upload } from "../src/core/uploader.js";
import { buildUpload, readUpload, uploadProblem } from "../src/core/uploads.js";
import { FakeGp200, FakeGp50 } from "../src/dev/fake-pedals.js";
import { FAST, FAST_READ, quietLog, snapTone, wavFile } from "./helpers.js";

const item = (pedal, kind, number, name = "Test 1") =>
  ({ kind, number, name, data: kind === "ir" ? convertIr(pedal, wavFile()).data : snapTone(pedal) });
const CASES = [["GP-50", "ir", 20, 112], ["GP-50", "snapTone", 80, 146], ["GP-200", "ir", 20, 35], ["GP-200", "snapTone", 10, 69]];
const fakeOf = (pedal) => (pedal === "GP-50" ? new FakeGp50() : new FakeGp200());

test("messages: the right number, and they read back as what was asked", () => {
  for (const [pedal, kind, number, count] of CASES) {
    const it = item(pedal, kind, number);
    const messages = buildUpload(pedal, it);
    assert.equal(messages.length, count, `${pedal} ${kind}`);
    assert.deepEqual(readUpload(pedal, messages), it);
  }
});

test("messages haven't changed since our pedals took them (2026-12-23)", () => {
  // The same builder's output was compared byte for byte with VLTN's that day.
  const hash = createHash("sha256");
  for (const [pedal, kind, number] of CASES) buildUpload(pedal, item(pedal, kind, number)).forEach((m) => hash.update(m));
  assert.equal(hash.digest("hex").slice(0, 16), "362ff0c6f43beb92");
});

test("refused before anything is built: missing places, bad names, bad data", () => {
  const bad = [
    ["GP-50", { ...item("GP-50", "snapTone", 81) }, /not a place for files/], ["GP-50", { ...item("GP-50", "snapTone", 0) }, /not a place for files/], ["GP-50", { ...item("GP-50", "ir", 21) }, /not a place for files/],
    ["GP-200", { ...item("GP-200", "snapTone", 11) }, /not a place for files/], ["GP-200", { ...item("GP-200", "ir", 0) }, /not a place for files/],
    ["GP-50", item("GP-50", "ir", 1, "Eleven char"), /up to 10/], ["GP-200", item("GP-200", "ir", 1, ""), /name/],
    ["GP-50", { ...item("GP-200", "ir", 1) }, /4096 bytes, expected 2048/], ["GP-50", { ...item("GP-200", "snapTone", 51) }, /expected 2696/],
  ];
  for (const [pedal, it, why] of bad) {
    assert.match(uploadProblem(pedal, it), why);
    assert.throws(() => buildUpload(pedal, it), why);
  }
});

test("damaged messages and SnapTone data are caught", () => {
  for (const [pedal, kind, number] of CASES) {
    const messages = buildUpload(pedal, item(pedal, kind, number));
    const flipped = messages.map((m, i) => (i === 20 ? Uint8Array.from(m, (b, j) => (j === 30 ? b ^ 1 : b)) : m));
    assert.throws(() => readUpload(pedal, flipped), `${pedal} ${kind} flipped`);
    assert.throws(() => readUpload(pedal, messages.toSpliced(5, 1)), `${pedal} ${kind} missing`);
    assert.throws(() => readUpload(pedal, messages.with(5, messages[6]).with(6, messages[5])), `${pedal} ${kind} swapped`);
  }
  const data = snapTone("GP-50");
  data[200] ^= 1;
  assert.match(snapToneProblem("GP-50", data), /checksum/);
});

test("upload: taken, checked, nothing else changed", async () => {
  for (const [pedal, kind, number] of CASES) {
    const fake = fakeOf(pedal);
    const log = quietLog();
    const before = await readNames(pedal, { ...fake, log, timing: FAST_READ });
    const it = item(pedal, kind, number);
    const r = await upload(pedal, it, before, { ...fake, log, timing: FAST, readTiming: FAST_READ });
    assert.equal(r.problem, null);
    assert.ok(r.ok && r.sent);
    assert.deepEqual(fake.uploads, [it]);
  }
});

test("upload: a refused GP-50 frame is sent again, three refusals stop it", async () => {
  for (const [refuse, ok] of [[2, true], [3, false]]) {
    const fake = fakeOf("GP-50");
    const log = quietLog();
    const before = await readNames("GP-50", { ...fake, log, timing: FAST_READ });
    fake.refuse = refuse;
    const r = await upload("GP-50", item("GP-50", "ir", 3), before, { ...fake, log, timing: FAST, readTiming: FAST_READ });
    assert.equal(r.ok, ok);
    assert.equal(r.sent, ok);
    assert.equal(fake.uploads.length, ok ? 1 : 0);
  }
});

test("upload: refused or silent GP-200, a wrong name after, and another place changed are all reported", async () => {
  const run = async (spoil) => {
    const fake = fakeOf("GP-200");
    const log = quietLog();
    const before = await readNames("GP-200", { ...fake, log, timing: FAST_READ });
    spoil(fake);
    return upload("GP-200", item("GP-200", "ir", 3), before, { ...fake, log, timing: FAST, readTiming: FAST_READ });
  };
  assert.match((await run((f) => { f.refuse = 1; })).problem, /refused the file \(code 2\)/);
  const dead = await run((f) => { f.dead = true; });
  assert.match(dead.problem, /didn't confirm/);
  assert.equal(dead.after, null);
  assert.match((await run((f) => { const l = f.load; f.load = function (k, n) { l.call(this, k, n, "Other"); }; })).problem, /shows "Other"/);
  assert.match((await run((f) => { const l = f.load; f.load = function (k, n, x) { l.call(this, k, n, x); l.call(this, k, 9, "Oops"); }; })).problem, /Other places changed too: User IR 9/);
});

test("IR: 24-bit samples are kept exactly, the first channel is used, other rates are converted", () => {
  const first = (r) => new DataView(r.data.buffer).getInt32(0, true);
  const at = Math.round(0.8 * 0x800000);
  assert.equal(first(convertIr("GP-50", wavFile())), at);
  assert.equal(first(convertIr("GP-50", wavFile({ channels: 2 }))), at);
  assert.equal(convertIr("GP-200", wavFile({ frames: 100 })).data.length, 4096);
  // A slow wave at 48 kHz comes out as the same wave at 44.1 kHz.
  const wave = (rate) => (i) => 0.5 * Math.sin(2 * Math.PI * 500 * i / rate);
  const got = new Int32Array(convertIr("GP-50", wavFile({ rate: 48000, at: wave(48000) })).data.buffer);
  for (let i = 60; i < 512; i++) assert.ok(Math.abs(got[i] / 0x800000 - wave(44100)(i)) < 0.002, `sample ${i}: ${got[i] / 0x800000}`);
});

test("IR: silent, cut short and other files are refused", () => {
  assert.throws(() => convertIr("GP-50", wavFile({ at: () => 0 })), /silent/);
  assert.throws(() => readWav(new TextEncoder().encode("{\"version\": 1}")), /isn't a WAV/);
  assert.throws(() => readWav(wavFile().subarray(0, 30)), /cut short/);
});

test("names from files fit the pedal", () => {
  assert.equal(nameFromFile("GP-50", "T-1 Lead_Cab M1965.wav"), "T-1 Lead_C");
  assert.equal(nameFromFile("GP-200", "T-1 Lead_Cab M1965.wav"), "T-1 Lead_Cab M1");
  assert.equal(nameFromFile("GP-50", "Büß  $amp.nam"), "Bu amp");
  assert.equal(nameProblem("GP-50", "a b"), null);
  assert.ok(nameProblem("GP-50", " a"));
  // The name offered when another place already has the one typed.
  assert.equal(freeName("GP-50", "Mesa", ["Mesa"]), "Mesa 2");
  assert.equal(freeName("GP-50", "Marshall 1", ["Marshall 1", "Marshall 2"]), "Marshall 3");
  assert.equal(freeName("GP-50", "Abcdefg hij", []), "Abcdefg 2"); // cut at a space: not two of them
  const nine = Array.from({ length: 8 }, (_, i) => `Abcdefgh ${i + 2}`);
  assert.equal(freeName("GP-50", "Abcdefghij", nine), "Abcdefg 10");
  for (const n of ["Mesa", "Abcdefghij", "A"]) assert.equal(nameProblem("GP-50", freeName("GP-50", n, nine)), null);
});

test("the log has the place and name of an upload, but none of the file's contents", async () => {
  for (const [pedal, kind, number, count] of CASES) {
    const log = quietLog();
    log.debugEnabled = true;
    const it = item(pedal, kind, number);
    const ports = { ...fakeOf(pedal), log };
    const before = await readNames(pedal, { ...ports, timing: FAST_READ });
    assert.ok((await upload(pedal, it, before, { ...ports, timing: FAST, readTiming: FAST_READ })).ok);
    const text = log.text();
    const messages = buildUpload(pedal, it).map(toHex);
    assert.ok(text.includes(messages[0].slice(0, 100)), "the start of the first message is there");
    assert.ok(text.includes(`message ${count} of ${count}`));
    const last = messages.findLastIndex((m, i) => i > 6 && new Set(m.split(" ")).size > 6); // one with real contents
    assert.ok(last > 6);
    assert.deepEqual(messages.filter((m, i) => i > 6 && new Set(m.split(" ")).size > 6 && text.includes(m)), []);
  }
});
