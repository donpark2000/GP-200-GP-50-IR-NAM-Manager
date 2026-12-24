import assert from "node:assert/strict";
import test from "node:test";
import { backUp, backupFolderProblem, needsBackup, restore } from "../src/core/backup.js";
import { convertIr } from "../src/core/ir-convert.js";
import { kindOfFile, loadFile, toLoadAgain } from "../src/core/loader.js";
import { readNames } from "../src/core/name-check.js";
import { bestRecord, compare, newRecord, withEntry, withIdentity, withIgnored, withTheirs } from "../src/core/record.js";
import { Store } from "../src/core/store.js";
import { FakeFolder } from "../src/dev/fake-folder.js";
import { FakeGp50 } from "../src/dev/fake-pedals.js";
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
  assert.deepEqual(status(r, now), ["match", "different", "missing", "other", "empty", "other", "empty"]);
  assert.deepEqual(status(r, null), ["recorded", "recorded", "recorded", "empty", "empty", "recorded", "empty"]);
  assert.equal(compare(r, now).length, 50); // 20 IRs and 30 SnapTones, no factory ones

  r = withIgnored(r, "ir", 2, { state: "loaded", name: "Theirs" });
  assert.deepEqual(status(r, now), ["match", "ignored", "missing", "other", "empty", "other", "empty"]);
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

test("a place remembers what it held before, newest first", () => {
  let r = newRecord("GP-50", "Mine");
  for (const n of ["A", "B", "C", "C"]) r = withEntry(r, "ir", 1, loaded(n, n));
  const [row] = compare(r, null);
  assert.equal(row.entry.name, "C");
  assert.deepEqual(row.before.map((e) => e.name), ["B", "A"]); // C loaded twice is one entry
});

test("files other software loaded are no problem; adding one's file makes it ours", async () => {
  const fake = new FakeGp50();
  fake.load("ir", 3, "Cab"); fake.load("snapTone", 53, "Amp");
  const now = await read(fake);
  const row = (rec) => compare(rec, now).find((x) => x.number === 3);
  const empty = newRecord("GP-50", "Mine");
  assert.deepEqual(compare(empty, now).filter((x) => x.status !== "empty").map((x) => x.status), ["other", "other"]);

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

test("two pedals of one model: the record that fits is picked", async () => {
  const fake = new FakeGp50();
  fake.load("ir", 1, "Bee");
  const a = withEntry(newRecord("GP-50", "A"), "ir", 1, loaded("Ay"));
  const b = withEntry(newRecord("GP-50", "B"), "ir", 1, loaded("Bee"));
  assert.equal(bestRecord([a, b], await read(fake)).name, "B");
  assert.equal(bestRecord([], await read(fake)), null);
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

test("backup: made when needed, five kept, other files left, restored exactly", async () => {
  const s = await setUp();
  await load(s);
  const dir = new FakeFolder("Backups");
  await dir.getFileHandle("mine.zip", { create: true });
  assert.ok(await needsBackup(s.store));
  for (let i = 0; i < 7; i++) await backUp(s.store, dir, new Date(2026, 0, 1, 0, 0, i));
  assert.ok(!(await needsBackup(s.store)));
  assert.deepEqual([...dir.items.keys()].sort(), ["IR and NAM backup 2026-01-01 000002.zip", "IR and NAM backup 2026-01-01 000003.zip",
    "IR and NAM backup 2026-01-01 000004.zip", "IR and NAM backup 2026-01-01 000005.zip", "IR and NAM backup 2026-01-01 000006.zip", "mine.zip"]);
  const zip = dir.items.get("IR and NAM backup 2026-01-01 000006.zip").data;
  const back = await restore(zip, new FakeFolder("New"));
  assert.deepEqual(back.library, s.store.library);
  assert.deepEqual(back.records, s.store.records);
  assert.deepEqual(await back.readFile(s.ir.id), wavFile());
  await assert.rejects(restore(zip, s.dir), /empty folder/);
  const broken = zip.slice();
  broken[broken.length >> 1] ^= 1;
  const target = new FakeFolder("New");
  await assert.rejects(restore(broken, target));
  assert.equal(target.items.size, 0);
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
