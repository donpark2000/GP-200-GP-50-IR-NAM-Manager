import assert from "node:assert/strict";
import test from "node:test";
import { toHex } from "../src/core/bytes.js";
import { buildMessage, decodeModel, decodePlace, isGp200Port, mayBeSent, replyTo, REQUESTS } from "../src/core/gp200-names.js";
import { FakeGp200 } from "../src/dev/fake-pedals.js";

const fromHex = (s) => Uint8Array.from(s.trim().split(/\s+/), (h) => parseInt(h, 16));

// A real reply from a GP-200 on 1.8.0, User IR 1, captured for phash/gp200editor.
const CAPTURED = fromHex(`f0 21 25 7e 47 50 2d 32 12 1c 00 00 00 00 09 01 00 01 08
  00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
  05 09 04 01 02 00 04 08 05 07 04 01 05 04 02 00 03 04 03 01 03 02 02 00 04 06 04 0e 03 05 00 00 f7`);

test("the requests are the published bytes", () => {
  const head = "f0 21 25 7e 47 50 2d 32 11";
  assert.equal(toHex(REQUESTS.identity), `${head} 04 00 00 00 00 01 02 00 00 00 00 00 f7`);
  assert.equal(toHex(REQUESTS.ir[0]), `${head} 1c 00 00 00 00 09 01 00 01 08 00 00 00 00 00 00 00 01${" 00".repeat(42)} f7`);
  assert.equal(toHex(REQUESTS.snapTone[5]), `${head} 1c 00 00 00 01 02 01 00 01 08 00 00 00 05 00 00 00 01${" 00".repeat(42)} f7`);
});

test("only the 32 known reads may be sent", () => {
  const all = Object.values(REQUESTS).flat();
  assert.equal(all.length, 32);
  for (const r of all) {
    assert.ok(mayBeSent(r));
    assert.ok(!mayBeSent(r.map((b, i) => (i === 8 ? 0x12 : b))), "the same message as a change");
  }
  assert.ok(!mayBeSent(buildMessage(0x11, [0x09, 0x10, 0x18, 0, 20, 0, 1, 0, ...new Array(20).fill(0)])), "place 21");
  assert.ok(!mayBeSent([0xc0, 5]), "a patch change");
});

test("a real captured reply decodes, and the fake makes the same bytes", () => {
  const place = decodePlace("ir", replyTo("ir", 0).push(CAPTURED));
  assert.deepEqual(place, { kind: "ir", number: 1, flag: 0, name: "YA HWAT 412 FN5", sum: 0, state: "loaded" });
  const pedal = new FakeGp200();
  pedal.load("ir", 1, "YA HWAT 412 FN5");
  assert.equal(toHex(pedal.reply(REQUESTS.ir[0])[0]), toHex(CAPTURED));
});

test("replies about something else are ignored, damaged ones refused", () => {
  assert.equal(replyTo("ir", 1).push(CAPTURED), "ignored", "another place");
  assert.equal(replyTo("snapTone", 0).push(CAPTURED), "ignored", "a SnapTone was asked for");
  assert.equal(replyTo("ir", 0).push(REQUESTS.ir[0]), "ignored", "a request, not a reply");
  assert.throws(() => replyTo("ir", 0).push(CAPTURED.slice(0, -1)), /no end mark/);
  assert.throws(() => replyTo("ir", 0).push(Uint8Array.from([...CAPTURED.slice(0, 60), 0xf7])), /number|expected 28/);
  assert.throws(() => replyTo("ir", 0).push(CAPTURED.map((b, i) => (i === 40 ? 0x10 : b))), /nibbles/);
});

test("the checksum field, empty places and odd flags", () => {
  const pedal = new FakeGp200();
  pedal.load("snapTone", 10, "Fender DRRI _ Cl", 0x89abcdef);
  pedal.irs[1].flag = 3;
  const read = (kind, n) => decodePlace(kind, replyTo(kind, n - 1).push(pedal.reply(REQUESTS[kind][n - 1])[0]));
  assert.deepEqual(read("snapTone", 10), { kind: "snapTone", number: 10, flag: 0, name: "Fender DRRI _ Cl", sum: 0x89abcdef, state: "loaded" });
  assert.equal(read("snapTone", 1).state, "empty");
  assert.equal(read("ir", 2).state, "unexpected");
});

test("models and port names", () => {
  assert.deepEqual([2, 3, 4, 9].map((t) => decodeModel([1, 0, t, 0])), ["GP-200", "GP-200LT", "GP-200JR", "unknown (type 9)"]);
  assert.deepEqual(["GP-200", "GP-200 MIDI 1", "GP-50", null].map(isGp200Port), [true, true, false, false]);
});
