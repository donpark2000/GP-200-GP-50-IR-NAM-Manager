// Reading names over Bluetooth: packets put together, and every way the connection can fail.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { connectBleMidi, toPacket, unpacker } from "../src/core/ble-midi.js";
import { toHex } from "../src/core/bytes.js";
import { decodeFirmware, decodePlaces, isGp50Port, replyTo, REQUESTS } from "../src/core/gp50-names.js";
import { Logger } from "../src/core/log.js";
import { compareReads, readNames } from "../src/core/name-check.js";
import { fakeBluetooth, toPackets } from "../src/dev/fake-bluetooth.js";
import { FakeGp50 } from "../src/dev/fake-pedals.js";

const FAST = { timeoutMs: 60, gapMs: 0, quietMs: 1 };
const fixtures = JSON.parse(readFileSync(new URL("fixtures/real-replies.json", import.meta.url), "utf8"));
const real = fixtures["GP-50"];
const realPackets = fixtures["GP-50 Bluetooth"];
const fromHex = (s) => Uint8Array.from(s.split(" "), (h) => parseInt(h, 16));

function unpack(packets) {
  const messages = [];
  const problems = [];
  const u = unpacker((m) => messages.push(toHex(m)), (p) => problems.push(p));
  packets.forEach((p) => u.push(p));
  return { messages, problems };
}

async function connect(fake) {
  const log = new Logger({ now: () => 0 });
  log.debugEnabled = true;
  const ports = await connectBleMidi({ bluetooth: fake, log, accept: isGp50Port, stepMs: 60, againMs: 1 });
  return { ports, log, text: () => log.lines.join("\n") };
}

test("requests go out as the published bytes, each in one packet", () => {
  // from gp5-wc's ble_sysex.json: request_ir_list, request_snaptones
  assert.equal(toHex(toPacket(REQUESTS.irs)).replaceAll(" ", ""), "8080f0020900010000000201020200f7");
  assert.equal(toHex(toPacket(REQUESTS.snapTones)).replaceAll(" ", ""), "8080f0030500010000000201020204f7");
  assert.throws(() => toPacket(new Uint8Array(19)), /21 bytes don't fit/);
  assert.equal(toPacket(new Uint8Array(18)).length, 20);
});

test("our pedal's real packets give the names, and the pretend pedal sends the same bytes", () => {
  const messages = unpack(realPackets.flatMap((r) => r.packets).map(fromHex));
  assert.equal(messages.messages.length, 20);
  assert.deepEqual(messages.problems, []);
  const places = {};
  for (const [i, what] of ["settings", "irs", "snapTones"].entries()) {
    assert.equal(realPackets[i].sent, toHex(toPacket(REQUESTS[what])));
    const reply = replyTo(what);
    const data = unpack(realPackets[i].packets.map(fromHex)).messages.map((m) => reply.push(fromHex(m))).at(-1);
    if (what === "settings") assert.equal(decodeFirmware(data), "1.1.0");
    else places[what] = decodePlaces(what === "irs" ? "ir" : "snapTone", data);
  }
  const loaded = Object.values(places).flat().filter((p) => p.state === "loaded").map((p) => [p.kind, p.number, p.name]);
  assert.deepEqual(loaded, [["ir", 1, "Marshall 1"], ["snapTone", 51, "Jcm800"], ["snapTone", 56, "Val Amp"]]);
  const pedal = new FakeGp50();
  pedal.pieceSize = 100;
  pedal.load(...loaded[0]);
  assert.deepEqual(toPackets(pedal.reply(REQUESTS.irs)).map(toHex), realPackets[1].packets);
});

test("our pedal's real replies survive any packet size, with or without the last time stamp", () => {
  const replies = real.flatMap((r) => r.replies);
  assert.ok(replies.length > 90, `${replies.length} replies`);
  let stamp = 0x80;
  for (const size of [5, 20, 23, 48, 100, 244]) {
    for (const stampEnd of [true, false]) {
      // every possible time stamp comes by, F0 and F7 too
      const packets = toPackets(replies.map(fromHex), { size, stampEnd, stamp: () => (stamp = stamp === 0xff ? 0x80 : stamp + 1) });
      assert.deepEqual(unpack(packets), { messages: replies, problems: [] }, `size ${size}, ${stampEnd}`);
    }
  }
});

test("several messages in one packet, and other MIDI in between", () => {
  const hex = (...list) => unpack(list.map(fromHex));
  const [a, b] = ["f0 01 02 f7", "f0 03 f7"];
  assert.deepEqual(hex("80 80 f0 01 02 80 f7 81 f0 03 81 f7").messages, [a, b]);
  assert.deepEqual(hex("80 80 f0 01 02 f7 80 f0 03 f7").messages, [a, b], "no time stamps before F7");
  assert.deepEqual(hex("80 80 f0 01 f7 f7 80 f0 03 f7").messages, ["f0 01 f7", b], "time stamp F7, then F7");
  assert.deepEqual(hex("80 80 c0 05"), { messages: [], problems: [] });
  assert.deepEqual(hex("80 80 f0 01 80 f8 02 80 f7").messages, [a], "a clock tick inside");
  assert.deepEqual(hex("80 80 c0 05 80 f0 03 80 f7").messages, [b]);
});

test("a lost packet is reported, and doesn't spoil the next message", () => {
  const [first] = toPackets([fromHex(real[0].replies[0])], { size: 20 }); // its other packets never come
  const got = unpack([first, ...toPackets([fromHex("f0 03 f7")])]);
  assert.deepEqual(got.messages, ["f0 03 f7"]);
  assert.match(got.problems.join(), /broke off after 18 bytes/);
  assert.match(unpack([Uint8Array.of(1, 2)]).problems.join(), /not a BLE-MIDI packet: 01 02/);
});

test("the names read by Bluetooth are the ones read by USB, and only the three reads are sent", async () => {
  const pedal = new FakeGp50();
  pedal.load("ir", 3, "Mesa 4x12");
  pedal.load("snapTone", 80, "Last one");
  const usb = await readNames("GP-50", { input: pedal.input, output: pedal.output, log: new Logger(), timing: FAST });
  const fake = fakeBluetooth({ pedal });
  const { ports, text } = await connect(fake);
  const ble = await readNames("GP-50", { ...ports, log: new Logger(), timing: FAST });
  assert.equal(ble.error, null);
  assert.deepEqual(compareReads(usb, ble), { pedal: "GP-50", compared: 100, total: 100, changes: [] });
  assert.equal(ble.device, "GP-50, firmware 1.1.0");
  assert.deepEqual(fake.written.map(toHex), Object.values(REQUESTS).map((r) => `80 80 ${toHex(r)}`));
  assert.deepEqual([ports.stats.packets, ports.stats.longest], [1 + 4 + 14, 212]);
  assert.match(text(), /"GP-50 BLE" chosen[^]*connecting, done[^]*allows read, writeWithoutResponse, notify[^]*DEBUG ~> 80 80 f0[^]*DEBUG <~ 80 80 f0/);
  ports.close();
  assert.ok(!fake.connected);
  assert.throws(() => ports.output.send(REQUESTS.irs), /connection is closed/);
  assert.doesNotMatch(text(), /WARN|ERROR/, "closing it ourselves isn't a problem");
});

test("a packet lost on the way: the names are read again", async () => {
  const fake = fakeBluetooth();
  let n = 0;
  fake.drop = () => ++n === 3;
  const { ports, log, text } = await connect(fake);
  const read = await readNames("GP-50", { ...ports, log, timing: FAST });
  assert.equal(read.error, null);
  assert.equal(read.rereads, 1);
  assert.match(text(), /WARN {2}User IR names, try 1 of 3/);
});

test("the connection lost halfway: the read stops, says so, and sends nothing more", async () => {
  const fake = fakeBluetooth();
  let n = 0;
  fake.drop = () => { if (++n === 3) fake.lose(); return false; }; // in the IR names
  const { ports, text } = await connect(fake);
  const read = await readNames("GP-50", { ...ports, log: new Logger(), timing: FAST });
  assert.equal(read.error, "The Bluetooth connection was lost.");
  assert.equal(fake.written.length, 2);
  assert.equal(read.places.length, 0);
  assert.match(text(), /WARN {2}The Bluetooth connection was lost/);
});

test("a link that drops while connecting is made again, up to 3 tries, with nothing sent meanwhile", async () => {
  for (const dropsFirst of [1, 2]) {
    const fake = fakeBluetooth({ dropsFirst });
    const { ports, text } = await connect(fake);
    assert.equal(fake.connects, dropsFirst + 1);
    assert.equal(fake.written.length, 0);
    assert.match(text(), /looking for its MIDI service, try 1 of 3: GATT Server is disconnected/);
    const read = await readNames("GP-50", { ...ports, log: new Logger(), timing: FAST });
    assert.equal(read.error, null, "the lost links are forgotten once one holds");
  }
  const never = fakeBluetooth({ dropsFirst: 9 });
  await assert.rejects(connect(never), /stopped while looking for its MIDI service\. GATT Server is disconnected/);
  assert.equal(never.connects, 3);
});

test("a write the browser refuses stops the read", async () => {
  const fake = fakeBluetooth();
  const { ports } = await connect(fake);
  fake.failWrites = true;
  const read = await readNames("GP-50", { ...ports, log: new Logger(), timing: FAST });
  assert.match(read.error, /Bluetooth couldn't send\. GATT operation failed/);
});

test("connecting: each way it can fail has its own words, and lets go of the pedal", async () => {
  await assert.rejects(connect(undefined), /This browser can't use Bluetooth/);
  await assert.rejects(connect(fakeBluetooth({ cancel: true })), /^Error: No pedal was chosen\.$/);
  for (const name of ["GP-5 BLE", "GP-500", null]) {
    const other = fakeBluetooth({ name });
    await assert.rejects(connect(other), /isn't a GP-50/, `${name}`);
    assert.ok(!other.connected && !other.written.length);
  }
  const audio = fakeBluetooth({ name: "GP-50 Audio", hasMidi: false });
  await assert.rejects(connect(audio), /stopped while looking for its MIDI service\. No Services/);
  assert.ok(!audio.connected);
  assert.equal(audio.connects, 1, "a device without MIDI isn't tried again");
  const stuck = fakeBluetooth();
  const choose = stuck.requestDevice;
  stuck.requestDevice = async (o) => { const d = await choose(o); d.gatt.connect = () => new Promise(() => {}); return d; };
  await assert.rejects(connect(stuck), /stopped while connecting\. No answer within 0\.06 s/);
  assert.deepEqual(stuck.asked.filters[0], { services: ["03b80e5a-ede8-4b33-a751-6ce34ec4c700"] });
});
