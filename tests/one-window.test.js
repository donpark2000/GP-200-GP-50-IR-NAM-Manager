// Two windows of the app, with a pretend of the browser's locks: one holder, the rest in line.
import assert from "node:assert/strict";
import test from "node:test";
import { onlyWindow } from "../src/ui/one-window.js";

const settle = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };

class Locks {
  line = new Map();
  request(name, job) {
    const line = this.line.get(name) ?? this.line.set(name, []).get(name);
    line.push(job);
    if (line.length === 1) this.held = job();
    return new Promise(() => {});
  }
  /** The window that has it closes. */
  close(name) { const line = this.line.get(name); line.shift(); line[0]?.(); }
}
/** A window: what it was told, and its timer to run by hand. */
const open = (locks, name = "app") => {
  const w = { works: false, waits: false, timer: null };
  onlyWindow(locks, name, () => { w.waits = true; }, { later: (f) => { w.timer = f; return 1; }, forget: () => { w.timer = null; } }).then(() => { w.works = true; }, (e) => { w.error = e; });
  return w;
};

test("the second window waits and says so, and works once the first is closed", async () => {
  const locks = new Locks();
  const one = open(locks);
  const two = open(locks);
  const other = open(locks, "another name");
  await settle();
  assert.deepEqual([one.works, one.timer], [true, null]); // never told to wait
  assert.ok(other.works);
  assert.equal(two.works, false);
  two.timer();
  assert.ok(two.waits);
  let letGo = false;
  locks.held.then(() => { letGo = true; });
  await settle();
  assert.equal(letGo, false); // the first keeps it as long as it's open
  locks.close("app");
  await settle();
  assert.ok(two.works);
});

test("a reload that gets it in time says nothing; a browser that refuses is reported", async () => {
  const locks = new Locks();
  open(locks);
  const again = open(locks);
  locks.close("app");
  await settle();
  assert.deepEqual([again.works, again.waits, again.timer], [true, false, null]);
  const refused = open({ request: async () => { throw new Error("no locks"); } });
  await settle();
  assert.equal(refused.error.message, "no locks");
  assert.equal(refused.works, false);
});
