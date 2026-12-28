import assert from "node:assert/strict";
import test from "node:test";
import { Logger } from "../src/core/log.js";
import { compareReads, describeComparison, placeLabel, readNames, summary } from "../src/core/name-check.js";
import { Reader } from "../src/core/reader.js";
import { FakeGp200, FakeGp50 } from "../src/dev/fake-pedals.js";

const FAST = { timeoutMs: 40, gapMs: 0, quietMs: 1 };

async function read(name, pedal) {
  const log = new Logger({ now: () => 0 });
  log.debugEnabled = true;
  const result = await readNames(name, { ...pedal, log, timing: FAST });
  return { result, log: log.lines.join("\n") };
}

test("GP-50: every place is read, with three requests", async () => {
  const pedal = new FakeGp50();
  pedal.load("ir", 20, "Mesa 4x12");
  const { result, log } = await read("GP-50", pedal);
  assert.equal(result.error, null);
  assert.equal(result.places.length, 100);
  assert.equal(pedal.sent.length, 3);
  assert.match(summary(result), /^GP-50, firmware 1\.1\.0\. 100 of 100 places read, 1 loaded, 49 empty, 50 factory, 0 re-reads/);
  assert.match(log, /User IR 20: loaded, flag 0, "Mesa 4x12"/);
  assert.match(log, /DEBUG -> f0 /);
  assert.equal(pedal.input.onmidimessage, null, "lets go of the port");
});

test("GP-200: every place is read, one request each", async () => {
  const pedal = new FakeGp200();
  pedal.load("snapTone", 6, "Fuzz");
  const { result, log } = await read("GP-200", pedal);
  assert.equal(result.error, null);
  assert.equal(result.places.length, 30);
  assert.match(log, /DST SnapTone 1: loaded, flag 0, "Fuzz"/);
  assert.equal(pedal.sent.length, 32);
  assert.match(summary(result), /^GP-200\. 30 of 30 places read, 1 loaded, 29 empty, 0 re-reads/);
});

for (const [name, Fake, fault, reason] of [
  ["GP-50", FakeGp50, "corrupt", /CRC/], ["GP-50", FakeGp50, "missing", /17 of 18 frames/],
  ["GP-50", FakeGp50, "silent", /no reply/], ["GP-200", FakeGp200, "silent", /no reply/],
]) {
  test(`${name}: a ${fault} reply is read again, and the log says so`, async () => {
    const pedal = new Fake();
    pedal.faults = [null, name === "GP-50" ? fault : null, name === "GP-50" ? null : fault];
    const { result, log } = await read(name, pedal);
    assert.equal(result.error, null);
    assert.equal(result.rereads, 1);
    assert.equal(result.places.length, result.total);
    assert.match(log, reason);
  });
}

for (const [type, model] of [[3, "a GP-200LT"], [4, "a GP-200JR"], [9, "another model, unknown (type 9)"]]) {
  test(`${model}: refused as soon as it says what it is`, async () => {
    const pedal = new FakeGp200();
    pedal.type = type;
    const { result, log } = await read("GP-200", pedal);
    assert.equal(result.error, `This is ${model}. The app only supports the GP-200 and GP-50.`);
    assert.equal(result.unsupported, true);
    assert.equal(result.places.length, 0);
    assert.equal(pedal.sent.length, 1, "asked what it is, and nothing after that");
    assert.ok(log.includes(`stopped. This is ${model}`));
  });
}

test("a pedal that doesn't answer isn't called unsupported", async () => {
  const pedal = new FakeGp200();
  pedal.dead = true;
  const { result } = await read("GP-200", pedal);
  assert.match(result.error, /no reply/);
  assert.equal(result.unsupported, false);
});

test("a pedal that stops answering ends the read after 3 tries; the rest is unread, not empty", async () => {
  const pedal = new FakeGp200();
  const send = pedal.output.send;
  pedal.output.send = (m) => { if (pedal.sent.length === 7) pedal.dead = true; send(m); };
  const { result } = await read("GP-200", pedal);
  assert.match(result.error, /User IR 6: no reply within 40 ms, 3 times/);
  assert.equal(result.places.length, 5);
  assert.equal(pedal.sent.length, 10, "7 answered, then 3 tries and no more");
  assert.match(summary(result), /5 of 30 places read.*Stopped:/);
});

test("nothing outside the list reaches the pedal", async () => {
  const pedal = new FakeGp50();
  const reader = new Reader({ ...pedal, log: new Logger({ now: () => 0 }), mayBeSent: () => false, timing: FAST });
  await assert.rejects(reader.ask("x", Uint8Array.of(0xc0, 1), () => ({})), /Refused to send/);
  assert.equal(pedal.sent.length, 0);
});

test("comparing two reads names exactly what changed", async () => {
  const pedal = new FakeGp200();
  pedal.load("ir", 1, "Same", 5);
  const { result: before } = await read("GP-200", pedal);
  const { result: again } = await read("GP-200", pedal);
  assert.deepEqual(compareReads(before, again), { pedal: "GP-200", compared: 30, total: 30, changes: [] });
  pedal.load("ir", 1, "Same", 6); // only the sum differs
  pedal.load("snapTone", 3, "New");
  const { result: after } = await read("GP-200", pedal);
  const c = compareReads(before, after);
  assert.deepEqual(c.changes.map((x) => [x.after.kind, x.after.number]), [["ir", 1], ["snapTone", 3]]);
  assert.match(describeComparison(c)[2], /SnapTone 3: empty, flag 1, "", sum 0 {2}-> {2}SnapTone 3: loaded, flag 0, "New"/);
});

test("a comparison with a read that stopped says how little it compared", async () => {
  const { result: before } = await read("GP-200", new FakeGp200());
  const c = compareReads(before, { ...before, places: before.places.slice(0, 4) });
  assert.match(describeComparison(c)[0], /4 of 30 places compared, 0 changed/);
});

test("places are numbered as Valeton's software shows them: the GP-200's DST ones start at 1 again", () => {
  const all = (pedal, kind, from, to) => Array.from({ length: to - from + 1 }, (_, i) => placeLabel(pedal, { kind, number: from + i }));
  const five = (what) => [1, 2, 3, 4, 5].map((n) => `${what} ${n}`);
  assert.deepEqual(all("GP-200", "snapTone", 1, 10), [...five("SnapTone"), ...five("DST SnapTone")]);
  assert.deepEqual(all("GP-200", "ir", 5, 6), ["User IR 5", "User IR 6"]);
  assert.deepEqual(all("GP-50", "snapTone", 5, 6), ["SnapTone 5", "SnapTone 6"], "the GP-50 has one list");
});
