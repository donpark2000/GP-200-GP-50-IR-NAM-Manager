import assert from "node:assert/strict";
import test from "node:test";
import { buildFrame, decodeFirmware, decodePlaces, isGp50Port, mayBeSent, parseFrame, replyTo, REQUESTS } from "../src/core/gp50-names.js";
import { toHex } from "../src/core/bytes.js";
import { FakeGp50 } from "../src/dev/fake-pedals.js";

test("the requests are the published bytes", () => {
  // Payloads 12 10, 12 20, 12 24; the CRCs worked out separately (Python).
  assert.deepEqual(Object.values(REQUESTS).map((r) => toHex(parseFrame(r).payload)), ["12 10", "12 20", "12 24"]);
  assert.equal(toHex(REQUESTS.irs), "f0 02 09 00 01 00 00 00 02 01 02 02 00 f7");
  assert.equal(toHex(REQUESTS.snapTones), "f0 03 05 00 01 00 00 00 02 01 02 02 04 f7");
});

test("only the three reads may be sent", () => {
  for (const r of Object.values(REQUESTS)) assert.ok(mayBeSent(r));
  let refused = 0;
  for (let kind = 0; kind < 256; kind++) {
    for (let fn = 0; fn < 256; fn++) {
      if (kind === 0x12 && [0x10, 0x20, 0x24].includes(fn)) continue;
      assert.ok(!mayBeSent(buildFrame(1, 0, [kind, fn])), `${kind} ${fn}`);
      refused++;
    }
  }
  assert.equal(refused, 65533);
  assert.ok(!mayBeSent([0xc0, 5]), "a patch change");
  assert.ok(!mayBeSent(REQUESTS.irs.slice(0, -1)));
});

test("a damaged frame is refused, whichever byte is hit", () => {
  const good = Array.from(buildFrame(2, 1, [1, 2, 3]));
  assert.deepEqual(parseFrame(good), { total: 2, index: 1, payload: [1, 2, 3] });
  for (let i = 0; i < good.length; i++) {
    assert.throws(() => parseFrame(good.map((b, j) => (j === i ? b ^ 1 : b))), undefined, `byte ${i}`);
  }
});

test("a reply is collected in any order, ignoring other messages", () => {
  const frames = new FakeGp50().reply(REQUESTS.irs);
  assert.equal(frames.length, 18, "as in valeton-gp50's captures (0x12)");
  const reply = replyTo("irs");
  const [first, ...rest] = frames;
  assert.equal(reply.push(new FakeGp50().reply(REQUESTS.snapTones)[0]), "ignored");
  assert.equal(reply.push(first), null);
  assert.equal(reply.push(buildFrame(3, 1, [9])), "ignored");
  rest.reverse();
  const got = rest.map((f) => reply.push(f));
  assert.ok(got.slice(0, -1).every((g) => g === null));
  assert.equal(got.at(-1).length, 340);
});

test("places: loaded, empty, factory and unexpected ones are told apart", () => {
  const pedal = new FakeGp50();
  pedal.load("snapTone", 51, "ABCDEFGHIJKLMNOP"); // fills the field, no end mark
  pedal.snapTones[59] = { flag: 1, name: "Not empty" };
  pedal.snapTones[2] = { flag: 7, name: "Odd" };
  const frames = pedal.reply(REQUESTS.snapTones);
  assert.equal(frames.length, 72, "as in valeton-gp50's captures (0x48)");
  const places = decodePlaces("snapTone", frames.flatMap((f) => parseFrame(f).payload).slice(2));
  assert.equal(places.length, 80);
  assert.deepEqual(places[50], { kind: "snapTone", number: 51, flag: 0, name: "ABCDEFGHIJKLMNOP", state: "loaded" });
  assert.deepEqual([places[0], places[51], places[59], places[2]].map((p) => p.state), ["factory", "empty", "unexpected", "unexpected"]);
  assert.throws(() => decodePlaces("snapTone", new Array(1359).fill(0)), /1359 bytes, expected 1360/);
});

test("firmware is found, or null", () => {
  assert.equal(decodeFirmware([2, 1, 1, 0, 9, 1, 1, 4, 0, 0, 1, 1, 0]), "1.1.0");
  assert.equal(decodeFirmware([2, 1, 1, 0, 9]), null);
  assert.equal(decodeFirmware([1, 1, 4, 0, 0]), null);
});

test("port names", () => {
  assert.deepEqual(["GP-50", "GP-50 MIDI 1", "GP-5", "GP-500", "GP-200", null].map(isGp50Port), [true, true, false, false, false, false]);
});
