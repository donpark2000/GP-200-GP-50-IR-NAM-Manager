import assert from "node:assert/strict";
import test from "node:test";
import { backUp, backupFolderProblem, needsBackup, restore } from "../src/core/backup.js";
import { convertIr } from "../src/core/ir-convert.js";
import { kindOfFile, loadFile, toLoadAgain } from "../src/core/loader.js";
import { readNames } from "../src/core/name-check.js";
import { bestRecord, compare, newRecord, withEntry, withIdentity, withIgnored, withNew, withTheirs } from "../src/core/record.js";
import { Store } from "../src/core/store.js";
import { createZip } from "../src/core/zip.js";
import { FakeFolder } from "../src/dev/fake-folder.js";
import { FakeGp200, FakeGp50 } from "../src/dev/fake-pedals.js";
import { FAST, FAST_READ, quietLog, snapTone, wavFile } from "./helpers.js";

const loaded = (name, file = "f1") => ({ state: "loaded", file, fileName: `${name}.wav`, name, date: "2026-12-23" });
const convert = async (pedal, kind, bytes) => (kind === "ir" ? convertIr(pedal, bytes).data : snapTone(pedal));
const read = (fake) => readNames("GP-50", { ...fake, log: quietLog(), timing: FAST_READ });
const NAM = new TextEncoder().encode('{"version": "0.5.4"}');

async function setUp() {
  const dir = new FakeFolder();
  const store = await Store.open(dir);
  const ir = await store.addFile({ name: "Cab.wav", kind: "ir", bytes: wavFile() });
  const slot = await store.saveRecord(null, newRecord("GP-50", "Mine"));
  return { dir, store, ir, slot, fake: new FakeGp50() };
}
const load = (s, over = {}) => loadFile({
  store: s.store, slot: s.slot, item: { kind: "ir", number: 2, name: "Cab", file: s.ir.id }, expected: { state: "empty", name: "User IR 2" },
  ports: s.fake, log: quietLog(), convert, timing: FAST, readTiming: FAST_READ, ...over,
});

test("every way the pedal and the record can differ", async () => {
  const fake = new FakeGp50();
  let r = newRecord("GP-50", "Mine");
  for (const [n, name, file] of [[1, "Same"], [2, "Ours"], [3, "Gone"], [6, "NoFile", null]]) r = withEntry(r, "ir", n, loaded(name, file));
  r = withEntry(r, "ir", 7, { state: "empty", date: "x" });
  fake.load("ir", 1, "Same"); fake.load("ir", 2, "Theirs"); fake.load("ir", 4, "New"); fake.load("ir", 6, "NoFile");
  const now = await read(fake);
  const status = (rec, rd) => compare(rec, rd).slice(0, 7).map((x) => x.status);
  assert.deepEqual(status(r, now), ["match", "different", "missing", "new", "empty", "other", "empty"]);
  assert.deepEqual(status(r, null), ["recorded", "recorded", "recorded", "empty", "empty", "recorded", "empty"]);
  assert.equal(compare(r, now).length, 100); // 20 IRs and 80 SnapTones

  r = withIgnored(r, "ir", 2, { state: "loaded", name: "Theirs" });
  assert.deepEqual(status(r, now), ["match", "ignored", "missing", "new", "empty", "other", "empty"]);
  fake.load("ir", 2, "Third");
  assert.equal(status(r, await read(fake))[1], "different"); // changed again: pointed out again
});

test("a file that can't be converted never reaches the pedal, and nothing is recorded", async () => {
  const s = await setUp();
  const bad = await s.store.addFile({ name: "Cut.wav", kind: "ir", bytes: wavFile().slice(0, 344) });
  let sent = 0;
  const send = s.fake.output.send.bind(s.fake.output);
  s.fake.output.send = (...a) => { sent++; return send(...a); };
  await assert.rejects(load(s, { item: { kind: "ir", number: 2, name: "Cut", file: bad.id } }), /cut short/);
  assert.equal(sent, 0);
  assert.deepEqual(s.slot.record, newRecord("GP-50", "Mine"));
  await load(s);
  assert.ok(sent > 0); // the counter does count
});

test("nothing is loaded onto a GP-200LT, and nothing is recorded", async () => {
  const s = await setUp();
  const slot = await s.store.saveRecord(null, newRecord("GP-200", "Big"));
  const fake = new FakeGp200();
  const onto = () => load(s, { slot, ports: fake, expected: { state: "empty", name: "User IR" } });
  fake.type = 3;
  const { read: after, problem } = await onto();
  assert.equal(problem, "This is a GP-200LT. The app only supports the GP-200 and GP-50. Nothing was loaded.");
  assert.equal(after, null);
  assert.equal(fake.uploads.length, 0);
  assert.deepEqual(slot.record, newRecord("GP-200", "Big"));
  fake.type = 2; // the same load onto a GP-200 does go through
  assert.equal((await onto()).problem, null);
  assert.equal(fake.uploads.length, 1);
});

test("a place remembers what it held before, newest first", () => {
  let r = newRecord("GP-50", "Mine");
  for (const n of ["A", "B", "C", "C"]) r = withEntry(r, "ir", 1, loaded(n, n));
  const [row] = compare(r, null);
  assert.equal(row.entry.name, "C");
  assert.deepEqual(row.before.map((e) => e.name), ["B", "A"]); // C loaded twice is one entry
});

test("a file other software loaded is new until its file is added or it's ignored", async () => {
  const fake = new FakeGp50();
  fake.load("ir", 3, "Cab"); fake.load("snapTone", 53, "Amp");
  const now = await read(fake);
  const row = (rec) => compare(rec, now).find((x) => x.number === 3);
  const empty = newRecord("GP-50", "Mine");
  assert.deepEqual(compare(empty, now).filter((x) => !["empty", "factory"].includes(x.status)).map((x) => x.status), ["new", "new"]);

  const file = { id: "f9", name: "Real cab.wav" };
  const add = (rec) => row(withIdentity(rec, "ir", 3, { file, name: "Cab", date: "d2" }));
  assert.equal(add(empty).status, "match");
  assert.equal(add(empty).entry.file, "f9");

  // Ours was replaced by other software, and the user keeps what's there.
  const ours = withEntry(empty, "ir", 3, loaded("Old"));
  assert.equal(row(ours).status, "different");
  const kept = withTheirs(ours, "ir", 3, "Cab", "d3");
  assert.equal(row(kept).status, "other");
  assert.deepEqual(add(kept).before.map((e) => e.name), ["Old"], "the same load, now known, isn't history");
});

test("other software's files: added, renamed and deleted ones are all noticed", async () => {
  const fake = new FakeGp50();
  fake.load("ir", 3, "Cab"); fake.load("ir", 4, "Room");
  const row = async (rec, n = 3) => compare(rec, await read(fake)).find((x) => x.kind === "ir" && x.number === n);
  const note = async (rec, date = "d1") => withNew(rec, await read(fake), date);
  const seen = await note(withEntry(newRecord("GP-50", "Mine"), "ir", 1, loaded("Ours")));
  assert.deepEqual(Object.keys(seen.places), ["ir 1", "ir 3", "ir 4"]);
  assert.equal(seen.places["ir 1"].entries[0].file, "f1"); // ours, deleted: left for the user
  assert.equal((await row(seen)).status, "new"); // still new at the next look
  assert.equal(await note(seen, "d2"), seen); // nothing to add: nothing to save

  const ignored = withTheirs(seen, "ir", 3, "Cab", "d2");
  assert.equal((await row(ignored)).status, "other");
  assert.equal(await note(ignored, "d3"), ignored); // ignored stays ignored

  fake.load("ir", 3, "Cab 2");
  assert.equal((await row(ignored)).status, "different");
  assert.equal((await row(await note(ignored))).status, "different"); // not turned into a new one
  assert.equal((await row(await note(seen))).entry.name, "Cab 2"); // still unsettled: just new, under its new name
  assert.equal((await note(seen)).places["ir 3"].entries.length, 1);

  // Deleted, whether the user had settled it or not (the developer's test, 2026-12-25).
  fake.irs[2] = { flag: 1, name: "User IR 3" }; fake.irs[3] = { flag: 1, name: "User IR 4" };
  assert.equal((await row(ignored)).status, "missing");
  assert.equal((await row(await note(seen), 4)).status, "missing");
  const removed = withEntry(seen, "ir", 4, { state: "empty", date: "d4" });
  assert.equal((await row(removed, 4)).status, "empty");
  fake.load("ir", 4, "Room");
  assert.equal((await row(await note(removed), 4)).status, "new"); // back again: pointed out again
});

test("a file only known by name can't be loaded again, and survives reopening the folder", async () => {
  const s = await setUp();
  s.fake.load("ir", 5, "Theirs");
  await s.store.saveRecord(s.slot, withNew(s.slot.record, await read(s.fake), "d1"));
  const again = await Store.open(s.dir);
  const { record } = again.records[0];
  assert.deepEqual(record, s.slot.record);
  assert.deepEqual((await again.checkLinks()).problems, []);
  const rows = compare(record, await read(new FakeGp50()));
  assert.equal(rows.find((x) => x.number === 5).status, "missing");
  assert.deepEqual(toLoadAgain(rows, record, again), []);
});

test("a factory SnapTone can be replaced, and a reset that brings it back is noticed", async () => {
  const s = await setUp();
  const nam = await s.store.addFile({ name: "Amp.nam", kind: "snapTone", bytes: NAM });
  const row = async (rec = s.slot.record) => compare(rec, await read(s.fake)).find((x) => x.kind === "snapTone" && x.number === 50);
  assert.equal((await row()).status, "factory");
  assert.equal(withNew(s.slot.record, await read(s.fake), "d1"), s.slot.record); // factory ones aren't new files
  assert.equal(compare(s.slot.record, null).filter((x) => x.status === "factory").length, 50); // not connected

  const r = await load(s, { item: { kind: "snapTone", number: 50, name: "Amp", file: nam.id }, expected: { state: "factory", name: "Factory 50" } });
  assert.equal(r.problem, null);
  assert.equal(s.fake.uploads[0].number, 50);
  assert.equal((await row()).status, "match");
  const theirs = withNew(newRecord("GP-50", "Other"), await read(s.fake), "d1"); // replaced by other software
  assert.equal((await row(theirs)).status, "new");

  s.fake = new FakeGp50(); // reset
  assert.equal((await row(theirs)).status, "missing");
  const back = await row();
  assert.deepEqual([back.status, back.pedal.name], ["missing", "Factory 50"]);
  const list = toLoadAgain(compare(s.slot.record, await read(s.fake)), s.slot.record, s.store);
  assert.deepEqual(list.map((x) => x.expected), [{ state: "factory", name: "Factory 50" }]);
  assert.equal((await row(withEntry(s.slot.record, "snapTone", 50, { state: "empty", date: "d2" }))).status, "factory");
});

test("two pedals of one model: the record that fits is picked", async () => {
  const fake = new FakeGp50();
  fake.load("ir", 1, "Bee");
  const a = withEntry(newRecord("GP-50", "A"), "ir", 1, loaded("Ay"));
  const b = withEntry(newRecord("GP-50", "B"), "ir", 1, loaded("Bee"));
  assert.equal(bestRecord([a, b], await read(fake)).name, "B");
  assert.equal(bestRecord([], await read(fake)), null);
  // Files known only by name count too.
  const c = withNew(newRecord("GP-50", "C"), await read(fake), "d1");
  assert.equal(bestRecord([a, c], await read(fake)).name, "C");
});

test("load: the file goes on the pedal and into the record, and survives reopening the folder", async () => {
  const s = await setUp();
  const { problem, read: after } = await load(s);
  assert.equal(problem, null);
  assert.equal(s.fake.uploads.length, 1);
  const again = await Store.open(s.dir);
  const row = compare(again.records[0].record, after).find((r) => r.kind === "ir" && r.number === 2);
  assert.equal(row.status, "match");
  assert.equal(row.entry.file, s.ir.id);
  assert.deepEqual(await again.readFile(s.ir.id), wavFile());
});

test("load: stops if the place changed since the user looked, or the file was changed", async () => {
  const s = await setUp();
  s.fake.load("ir", 2, "Surprise");
  assert.match((await load(s)).problem, /has changed since you looked/);
  (await s.store.filesDir.items.get("Cab.wav")).data[100] ^= 1;
  await assert.rejects(load(s), /has been changed/);
  assert.equal(s.fake.uploads.length, 0);
  assert.deepEqual(s.slot.record.places, {});
});

test("load: a pedal that refuses leaves the record alone; a full disk is reported", async () => {
  const s = await setUp();
  s.fake.refuse = 3;
  assert.match((await load(s)).problem, /stopped taking the file/);
  assert.deepEqual(s.slot.record.places, {});
  s.fake.refuse = 0;
  s.store.pedalsDir.failWrites = true;
  assert.match((await load(s)).problem, /loaded, but the record couldn't be saved: the disk is full/);
});

test("after a reset, everything on record is offered again", async () => {
  const s = await setUp();
  await load(s);
  const reset = await read(new FakeGp50());
  const list = toLoadAgain(compare(s.slot.record, reset), s.slot.record, s.store);
  assert.deepEqual(list, [{ item: { kind: "ir", number: 2, name: "Cab", file: s.ir.id }, expected: { state: "empty", name: "User IR 2" } }]);
});

test("library: stored once, names never clash, in-use files can't be deleted", async () => {
  const s = await setUp();
  assert.equal((await s.store.addFile({ name: "Other name.wav", kind: "ir", bytes: wavFile() })).id, s.ir.id);
  const two = await s.store.addFile({ name: "cab.WAV", kind: "ir", bytes: wavFile({ frames: 50 }) });
  assert.equal(two.stored, "cab (2).WAV");
  await load(s);
  await assert.rejects(s.store.deleteFile(s.ir.id), /still uses/);
  await s.store.saveRecord(s.slot, withEntry(s.slot.record, "ir", 2, loaded("New", two.id)));
  assert.equal(s.store.usesOf(s.ir.id).before.length, 1);
  await s.store.deleteFile(s.ir.id); // only a past entry has it
  assert.equal((await s.store.checkLinks()).problems.length, 0);
});

test("a folder with other files, a damaged record and a newer one are refused, not overwritten", async () => {
  const other = new FakeFolder("Photos");
  await other.getFileHandle("cat.jpg", { create: true });
  await assert.rejects(Store.open(other), /has other files/);
  const s = await setUp();
  const f = s.store.pedalsDir.items.get("gp-50.json");
  const good = f.data;
  f.data = good.slice(0, 20);
  await assert.rejects(Store.open(s.dir), /gp-50\.json is damaged/);
  f.data = new TextEncoder().encode('{"format": 99}');
  await assert.rejects(Store.open(s.dir), /newer version/);
});

const zips = (dir) => [...dir.items.keys()].sort().map((n) => n.replace("IR and NAM backup ", "").replace(".zip", ""));
const at = (day, hour = 9) => new Date(2026, 0, day, hour);
/** Any change to the record, so a backup is due. */
const change = (s, name) => s.store.saveRecord(s.slot, { ...s.slot.record, name });

test("backup: one a day, brought up to date after each change; the last five days kept, other files left", async () => {
  const s = await setUp();
  const dir = new FakeFolder("Backups");
  await dir.getFileHandle("mine.zip", { create: true });
  assert.ok(await needsBackup(s.store));
  for (const day of [1, 2, 4, 5, 8, 9]) { // days without changes don't count
    for (const hour of [9, 10, 11]) {
      await change(s, `day ${day}, ${hour}`);
      assert.ok(await needsBackup(s.store));
      assert.deepEqual((await backUp(s.store, dir, at(day, hour))).notDeleted, []);
      assert.ok(!(await needsBackup(s.store)));
    }
  }
  assert.deepEqual(zips(dir), ["2026-01-02 110000", "2026-01-04 110000", "2026-01-05 110000", "2026-01-08 110000", "2026-01-09 110000", "mine"]);
  const back = await restore(dir.items.get("IR and NAM backup 2026-01-05 110000.zip").data, new FakeFolder("New"));
  assert.equal(back.records[0].record.name, "day 5, 11"); // the day's last state
});

test("backup: another data folder's backup of the same day isn't replaced, and a clock set back doesn't delete the new one", async () => {
  const s = await setUp();
  const dir = new FakeFolder("Backups");
  await backUp(s.store, dir, at(1));
  // Yesterday's is restored, and the restored folder goes on using the same backup folder.
  const yesterday = dir.items.get("IR and NAM backup 2026-01-01 090000.zip").data;
  await change(s, "today's work");
  await backUp(s.store, dir, at(2, 9));
  const other = await restore(yesterday, new FakeFolder("Restored"));
  assert.ok(await needsBackup(other));
  await backUp(other, dir, at(2, 10));
  assert.deepEqual(zips(dir), ["2026-01-01 090000", "2026-01-02 090000", "2026-01-02 100000"]);
  await backUp(other, dir, at(2, 11)); // its own is replaced
  assert.deepEqual(zips(dir), ["2026-01-01 090000", "2026-01-02 090000", "2026-01-02 110000"]);

  for (const day of [3, 4, 5, 6]) await backUp(s.store, dir, at(day));
  await backUp(s.store, dir, new Date(2025, 0, 1));
  assert.ok(zips(dir).includes("2025-01-01 000000"));
});

test("backup: one that fails leaves the old ones and nothing of itself; an interrupted one is cleared away", async () => {
  const s = await setUp();
  const dir = new FakeFolder("Backups");
  await backUp(s.store, dir, at(1, 9));
  await change(s, "new");
  dir.failWrites = true;
  await assert.rejects(backUp(s.store, dir, at(1, 10)), /disk is full/);
  assert.deepEqual(zips(dir), ["2026-01-01 090000"]);
  assert.ok(await needsBackup(s.store)); // still due, so the next change tries again
  dir.failWrites = false;
  await dir.getFileHandle("IR and NAM backup 2026-01-01 095959.zip", { create: true }); // empty: closed in the middle
  const remove = dir.removeEntry.bind(dir);
  dir.removeEntry = async (n) => { if (n.includes("090000")) throw new Error("in use"); return remove(n); };
  assert.deepEqual((await backUp(s.store, dir, at(1, 10))).notDeleted, ["IR and NAM backup 2026-01-01 090000.zip"]);
  assert.deepEqual(zips(dir), ["2026-01-01 090000", "2026-01-01 100000"]);
});

test("backup: a change made while one is being written is still due afterwards", async () => {
  const s = await setUp();
  const contents = s.store.contents.bind(s.store);
  s.store.contents = async () => { const c = await contents(); await change(s, "meanwhile"); return c; };
  await backUp(s.store, new FakeFolder("Backups"), at(1));
  assert.ok(await needsBackup(s.store));
});

test("restore: everything comes back exactly; a damaged or foreign zip writes nothing", async () => {
  const s = await setUp();
  await load(s);
  const dir = new FakeFolder("Backups");
  const { name } = await backUp(s.store, dir, at(1));
  const zip = dir.items.get(name).data;
  const back = await restore(zip, new FakeFolder("New"));
  assert.deepEqual(back.library, s.store.library);
  assert.deepEqual(back.records, s.store.records);
  assert.deepEqual(await back.readFile(s.ir.id), wavFile());
  assert.deepEqual([...back.dir.items.keys()].sort(), [...s.dir.items.keys()].sort());
  await assert.rejects(restore(zip, s.dir), /empty folder/);

  const flipped = zip.slice();
  flipped[flipped.length >> 1] ^= 1;
  const text = (v) => new TextEncoder().encode(JSON.stringify(v));
  const newer = createZip([{ name: "settings.json", data: text({ format: 99 }) }]);
  const noFiles = createZip([{ name: "settings.json", data: text(s.store.settings) }, { name: "library/library.json", data: text(s.store.library) }]);
  for (const [bytes, says] of [[flipped, /damaged/], [zip.slice(0, 500), /damaged/], [new Uint8Array(0), /damaged/], [wavFile(), /isn't a backup/],
    [createZip([{ name: "a.txt", data: text(1) }]), /isn't one of this app's backups/], [newer, /newer version/], [noFiles, /Cab\.wav.*missing/]]) {
    const target = new FakeFolder("New");
    await assert.rejects(restore(bytes, target), says);
    assert.equal(target.items.size, 0, String(says));
  }
});

test("restore: a disk that fills up leaves the folder empty, so it can be tried again", async () => {
  const s = await setUp();
  const dir = new FakeFolder("Backups");
  const { name } = await backUp(s.store, dir, at(1));
  const target = new FakeFolder("New");
  const sub = target.getDirectoryHandle.bind(target);
  let full = true;
  target.getDirectoryHandle = async (...a) => Object.assign(await sub(...a), { failWrites: full });
  await assert.rejects(restore(dir.items.get(name).data, target), /couldn't be restored: the disk is full/);
  assert.equal(target.items.size, 0);
  full = false;
  assert.equal((await restore(dir.items.get(name).data, target)).library.files.length, 1);
});

test("backup: a changed file stops it and keeps the old ones; the data folder is refused", async () => {
  const s = await setUp();
  const dir = new FakeFolder("Backups");
  await backUp(s.store, dir, new Date(2026, 0, 1));
  s.store.filesDir.items.get("Cab.wav").data[99] ^= 1;
  await assert.rejects(backUp(s.store, dir, new Date(2026, 0, 2)), /has been changed/);
  assert.equal(dir.items.size, 1);
  assert.match(await backupFolderProblem(s.dir, s.dir), /can't go in the data folder/);
  assert.match(await backupFolderProblem(s.dir, s.store.libraryDir), /can't go in the data folder/);
  assert.equal(await backupFolderProblem(s.dir, dir), null);
});

test("a file's kind comes from its contents", () => {
  assert.deepEqual([wavFile(), NAM, new Uint8Array(9)].map(kindOfFile), ["ir", "snapTone", null]);
});
