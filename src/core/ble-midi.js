// MIDI over Bluetooth (BLE-MIDI) through Web Bluetooth, shaped like a Web MIDI port
// pair, so the reader works with it unchanged. On trial since 2026-12-28 (journal,
// Q27), for reading names: a message to the pedal must fit one packet.
//
//   packet = header, then for each message: time stamp, the message
//   A long SysEx goes on in the next packet: header, more data. Before its F7 there's
//   a time stamp again. Header and time stamps are 0x80-0xFF; data is below 0x80.
//
// The format is the MIDI Association's BLE-MIDI. That the GP-50 speaks it, with the
// same SysEx as by USB, and takes 80 80 F0 ... F7, are facts from
// davidfalcaoneto/Editor_GP-5_GP-50 and helvecioneto/gp5-wc. No code from either.

import { toHex } from "./bytes.js";

export const MIDI_SERVICE = "03b80e5a-ede8-4b33-a751-6ce34ec4c700";
export const MIDI_CHARACTERISTIC = "7772e5db-3868-4112-a1a9-f2669d106bf3";
/** Every Bluetooth LE connection takes this many bytes in one packet; a longer one may be cut. */
const PACKET_MAX = 20;
/** For the whole reply, and Bluetooth is slower than USB. A first guess, to set from the trial. */
export const BLE_TIMING = Object.freeze({ timeoutMs: 10000, gapMs: 50, quietMs: 1000 });
const STEP_MS = 30000;
/** Connecting again right after a disconnect fails about every other time on our pedal (journal, 2026-12-28). */
const LINK_TRIES = 3;

/** One whole message as one packet. */
export function toPacket(msg) {
  const packet = Uint8Array.from([0x80, 0x80, ...msg]);
  if (packet.length > PACKET_MAX) throw new Error(`Not sent: ${packet.length} bytes don't fit a Bluetooth packet of ${PACKET_MAX}`);
  return packet;
}

/** Puts SysEx messages back together: push(packet) calls onMessage with each whole one. Other MIDI, such as a patch change, is left out. */
export function unpacker(onMessage, onProblem = () => {}) {
  let sysex = null; // the one being collected, over several packets
  const breakOff = () => {
    if (sysex) onProblem(`a message broke off after ${sysex.length} bytes`);
    sysex = null;
  };
  return {
    push(packet) {
      if (!(packet[0] >= 0x80)) return onProblem(`not a BLE-MIDI packet: ${toHex(packet)}`);
      for (let i = 1; i < packet.length; i++) {
        let b = packet[i];
        if (b < 0x80) {
          sysex?.push(b);
          continue;
        }
        const ends = sysex && b === 0xf7; // some senders leave out the time stamp before F7
        const stamped = packet[i + 1] >= 0x80 && !(ends && packet[i + 1] !== 0xf7);
        if (stamped) b = packet[++i];
        if (b === 0xf0) {
          breakOff();
          sysex = [b];
        } else if (b === 0xf7) {
          if (sysex) onMessage(Uint8Array.from([...sysex, b]));
          sysex = null;
        } else if (stamped && b < 0xf0) breakOff(); // another message; the real-time ones (F8-FF) may come in between
      }
    },
  };
}

/** The browser's own errors, in words for the user. */
function inWords(e, step) {
  if (step === "choosing" && e.name === "NotFoundError") return new Error("No pedal was chosen.");
  if (e.name === "SecurityError" || e.name === "NotAllowedError") return new Error("The browser blocked Bluetooth. Allow it for this site, then try again.");
  return new Error(`Bluetooth stopped while ${step}. ${e.message}`);
}

/**
 * Lets the user choose a pedal in the browser's own window, and connects to it. Call it
 * straight from a click. Sends nothing to the pedal itself.
 * @param bluetooth navigator.bluetooth, or a fake
 * @param {(name: string) => boolean} accept whether a device of this name may be used
 * @returns {{ name, input, output, stats, close }} input and output as Web MIDI has them
 */
export async function connectBleMidi({ bluetooth, log, accept, stepMs = STEP_MS, againMs = 500 }) {
  if (!bluetooth) throw new Error("This browser can't use Bluetooth. Use Edge or Chrome.");
  let step = "choosing";
  let device = null;
  const during = async (name, job) => {
    step = name;
    const t0 = performance.now();
    let timer;
    const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`No answer within ${stepMs / 1000} s.`)), stepMs); });
    try {
      const got = await Promise.race([job(), late]);
      log.info(`Bluetooth: ${name}, done in ${Math.round(performance.now() - t0)} ms`);
      return got;
    } finally {
      clearTimeout(timer);
    }
  };

  const input = { onmidimessage: null };
  const stats = { packets: 0, bytes: 0, longest: 0 };
  let problem = null; // why nothing more can be sent
  let closed = false;
  const lost = () => {
    if (closed) return;
    problem = "The Bluetooth connection was lost.";
    log.warn(problem);
  };
  const close = () => {
    closed = true;
    problem ??= "The Bluetooth connection is closed.";
    device?.removeEventListener("gattserverdisconnected", lost);
    device?.gatt.disconnect();
  };

  try {
    device = await bluetooth.requestDevice({ filters: [{ services: [MIDI_SERVICE] }, { namePrefix: "GP-50" }], optionalServices: [MIDI_SERVICE] });
    log.info(`Bluetooth: "${device.name}" chosen`);
    if (!accept(device.name)) throw Object.assign(new Error(`“${device.name ?? "That device"}” isn't a GP-50. Choose “GP-50 BLE”.`), { ours: true });
    device.addEventListener("gattserverdisconnected", lost);
    let port;
    for (let attempt = 1; !port; attempt++) {
      problem = null;
      try {
        const server = await during("connecting", () => device.gatt.connect());
        const service = await during("looking for its MIDI service", () => server.getPrimaryService(MIDI_SERVICE));
        port = await during("opening its MIDI service", () => service.getCharacteristic(MIDI_CHARACTERISTIC));
      } catch (e) {
        if (e.name !== "NetworkError" || attempt === LINK_TRIES) throw e;
        log.warn(`Bluetooth, ${step}, try ${attempt} of ${LINK_TRIES}: ${e.message}`);
        await new Promise((r) => setTimeout(r, againMs));
      }
    }
    const can = ["read", "write", "writeWithoutResponse", "notify"].filter((p) => port.properties[p]);
    log.info(`Bluetooth: the MIDI service allows ${can.join(", ") || "nothing"}`);

    const messages = unpacker((data) => input.onmidimessage?.({ data }), (text) => log.warn(`Bluetooth: ${text}`));
    port.addEventListener("characteristicvaluechanged", ({ target: { value } }) => {
      const packet = new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
      stats.packets++;
      stats.bytes += packet.length;
      stats.longest = Math.max(stats.longest, packet.length);
      log.debug(`<~ ${toHex(packet)}`);
      messages.push(packet);
    });
    await during("starting to listen", () => port.startNotifications());

    let writes = Promise.resolve(); // one at a time: the browser refuses a second one meanwhile
    const write = (p) => (port.properties.writeWithoutResponse ? port.writeValueWithoutResponse(p) : port.writeValueWithResponse(p));
    const output = {
      send(msg) {
        if (problem) throw new Error(problem);
        const packet = toPacket(msg);
        log.debug(`~> ${toHex(packet)}`);
        writes = writes.then(() => write(packet)).catch((e) => {
          problem ??= `Bluetooth couldn't send. ${e.message}`;
          log.error(problem);
        });
      },
    };
    return { name: device.name, input, output, stats, close };
  } catch (e) {
    log.error(`Bluetooth, ${step}: ${e.name}: ${e.message}`);
    close();
    throw e.ours ? e : inWords(e, step);
  }
}
