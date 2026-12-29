// A pretend GP-50 on Bluetooth: navigator.bluetooth's part, in front of the pretend pedal.
// It answers as our pedal did on 2026-12-28: longer pieces than by USB, each message whole in one
// packet, and no time stamp before F7 (tests/ble-midi.test.js checks the bytes). toPackets can
// also cut them smaller, as the BLE-MIDI format allows and another device or computer may do.

import { FakeGp50 } from "./fake-pedals.js";

/** Messages as BLE-MIDI packets of up to `size` bytes. `stampEnd`: a time stamp before each F7. */
export function toPackets(messages, { size = 244, stampEnd = false, stamp = () => 0x80 } = {}) {
  const packets = [];
  for (const msg of messages) {
    let packet = [0x80, stamp(), 0xf0];
    for (const b of msg.slice(1, -1)) {
      if (packet.length === size) {
        packets.push(packet);
        packet = [0x80];
      }
      packet.push(b);
    }
    const end = stampEnd ? [stamp(), 0xf7] : [0xf7];
    if (packet.length + end.length > size) {
      packets.push(packet);
      packet = [0x80];
    }
    packets.push([...packet, ...end]);
  }
  return packets.map((p) => Uint8Array.from(p));
}

export function fakeBluetooth({ pedal = new FakeGp50(), name = "GP-50 BLE", packets = {}, cancel = false, hasMidi = true, dropsFirst = 0 } = {}) {
  pedal.pieceSize = 100;
  const heard = { port: [], device: [] };
  const on = (list) => ({ addEventListener: (_, fn) => list.push(fn), removeEventListener: (_, fn) => { const i = list.indexOf(fn); if (i >= 0) list.splice(i, 1); } });
  const fake = { pedal, written: [], asked: null, connects: 0, connected: false, failWrites: false, drop: null };
  const error = (kind, text) => Object.assign(new Error(text), { name: kind });
  let listening = false;

  pedal.input.onmidimessage = ({ data }) => { // what the pedal says goes out as packets
    if (!listening) return;
    for (const p of toPackets([data], packets)) {
      if (!fake.connected || fake.drop?.(p)) continue;
      const bytes = new Uint8Array([9, 9, ...p]); // the browser's view needn't start at the buffer's start
      heard.port.forEach((fn) => fn({ target: { value: new DataView(bytes.buffer, 2, p.length) } }));
    }
  };
  const port = {
    ...on(heard.port),
    properties: { read: true, writeWithoutResponse: true, notify: true },
    startNotifications: async () => { listening = true; },
    writeValueWithoutResponse: async (packet) => {
      if (!fake.connected) throw error("NetworkError", "GATT Server is disconnected.");
      if (fake.failWrites) throw error("NotSupportedError", "GATT operation failed for unknown reason.");
      if (packet.length > 20 || packet[0] !== 0x80 || packet[1] !== 0x80 || packet[2] !== 0xf0) throw new Error(`Not as the pedal takes it: ${packet}`);
      fake.written.push(packet);
      pedal.output.send(packet.slice(2));
    },
  };
  const service = { getCharacteristic: async () => port };
  const device = {
    name, ...on(heard.device),
    gatt: {
      connect: async () => { fake.connected = true; fake.connects++; return { getPrimaryService: async () => {
        if (fake.connects <= dropsFirst) { fake.lose(); throw error("NetworkError", "GATT Server is disconnected. Cannot retrieve services."); }
        if (!hasMidi) throw error("NotFoundError", "No Services matching UUID found in Device."); return service; } }; },
      disconnect: () => fake.lose(),
    },
  };
  fake.lose = () => {
    if (!fake.connected) return;
    fake.connected = listening = false;
    [...heard.device].forEach((fn) => fn());
  };
  fake.requestDevice = async (options) => {
    fake.asked = options;
    if (cancel) throw error("NotFoundError", "User cancelled the requestDevice() chooser.");
    return device;
  };
  return fake;
}
