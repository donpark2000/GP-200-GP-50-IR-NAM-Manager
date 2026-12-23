// What our own pedals sent on 2026-12-23, against the decoder and the fakes.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { toHex } from "../src/core/bytes.js";
import { Logger } from "../src/core/log.js";
import { readNames } from "../src/core/name-check.js";
import { FakeGp200, FakeGp50 } from "../src/dev/fake-pedals.js";

const real = JSON.parse(readFileSync(new URL("fixtures/real-replies.json", import.meta.url), "utf8"));

/** Answers each request with what the real pedal answered. */
function replay(name) {
  const input = { onmidimessage: null };
  const left = [...real[name]];
  const send = (msg) => {
    const next = left.shift();
    assert.equal(toHex(msg), next?.sent);
    const data = next.replies.map((r) => Uint8Array.from(r.split(" "), (h) => parseInt(h, 16)));
    setTimeout(() => data.forEach((d) => input.onmidimessage?.({ data: d })), 0);
  };
  return { input, output: { send }, left };
}

const loaded = {
  "GP-50": [["ir", 3, "T-1 Lead_C"], ["snapTone", 53, "T1 LeadAmp"]],
  "GP-200": [["ir", 1, "T-1 Lead_Cab M1"], ["snapTone", 3, "T-1 Lead_Amp M1"]],
};

for (const [name, empty, factory] of [["GP-50", 48, 50], ["GP-200", 28, 0]]) {
  test(`${name}: the real replies decode, with nothing unexpected`, async () => {
    const pedal = replay(name);
    const r = await readNames(name, { ...pedal, log: new Logger({ now: () => 0 }), timing: { timeoutMs: 200, gapMs: 0, quietMs: 1 } });
    assert.equal(r.error, null);
    assert.equal(pedal.left.length, 0);
    const of = (state) => r.places.filter((p) => p.state === state);
    assert.deepEqual(of("loaded").map((p) => [p.kind, p.number, p.name]), loaded[name]);
    assert.deepEqual([of("empty").length, of("factory").length, of("unexpected").length], [empty, factory, 0]);
  });
}

test("the fakes answer the same bytes as the real pedals", () => {
  let checked = 0;
  for (const [name, fake] of [["GP-50", new FakeGp50()], ["GP-200", new FakeGp200()]]) {
    for (const args of loaded[name]) fake.load(...args);
    for (const { sent, replies } of real[name]) {
      if (name === "GP-50" && !sent.endsWith("01 02 02 00 f7")) continue; // factory names and settings differ
      assert.deepEqual(fake.reply(Uint8Array.from(sent.split(" "), (h) => parseInt(h, 16))).map(toHex), replies);
      checked += replies.length;
    }
  }
  assert.equal(checked, 18 + 31);
});
