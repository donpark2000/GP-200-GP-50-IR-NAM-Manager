// Two pedals of one model: nothing tells them apart, so nothing is read or sent while both are there,
// and the one left isn't taken for the one that was read.
import assert from "node:assert/strict";
import test from "node:test";
import { fakeMidiAccess } from "../src/dev/fake-pedals.js";
import { Pedals } from "../src/ui/pedals.js";
import { quietLog } from "./helpers.js";

function setUp() {
  const told = [];
  const pedals = new Pedals({ log: quietLog(), onChange: (changed) => told.push(changed) });
  pedals.access = fakeMidiAccess();
  pedals.watch();
  const { inputs, outputs } = pedals.access;
  const change = (map, key, port) => { if (port) map.set(key, port); else map.delete(key); pedals.access.onstatechange(); };
  const second = { name: "2- GP-50", state: "connected", open: async () => {}, close: async () => {} };
  return { pedals, told, inputs, outputs, change, second };
}

test("one of each model: both can be used, and opening a port isn't a change", async () => {
  const { pedals, told } = setUp();
  assert.deepEqual(pedals.connected(), ["GP-50", "GP-200"]);
  assert.equal(await pedals.use("GP-50", async ({ input }) => input.name), "GP-50");
  assert.ok(!pedals.several("GP-50"));
  pedals.access.onstatechange();
  assert.deepEqual(told, []);
});

test("a second GP-50: refused, told at once, and told again when one goes", async () => {
  const { pedals, told, inputs, outputs, change, second } = setUp();
  change(inputs, "b", second);
  assert.ok(pedals.several("GP-50"), "one port is enough");
  change(outputs, "b", second);
  assert.deepEqual(told.splice(0), [["GP-50"], ["GP-50"]]);
  let ran = false;
  await assert.rejects(pedals.use("GP-50", async () => { ran = true; }), /Two GP-50s are connected.*Unplug one/);
  assert.ok(!ran);
  assert.equal(await pedals.use("GP-200", async () => "fine"), "fine");
  change(inputs, "GP-50"); // the first one goes: the one left could be either
  change(outputs, "GP-50");
  assert.deepEqual(told.splice(0), [["GP-50"], ["GP-50"]]);
  assert.ok(!pedals.several("GP-50"));
  assert.deepEqual(pedals.connected(), ["GP-50", "GP-200"]);
});

test("a pedal switched off is a change, though its port stays in the list", () => {
  const { pedals, told, inputs } = setUp();
  inputs.get("GP-200").state = "disconnected";
  pedals.access.onstatechange();
  assert.deepEqual(told, [["GP-200"]]);
  assert.deepEqual(pedals.connected(), ["GP-50"]);
});
