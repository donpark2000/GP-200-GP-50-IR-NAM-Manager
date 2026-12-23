// Fake pedals for the tests and for check.html?fake. tests/real-replies.test.js
// checks that they answer byte for byte like our own two pedals did.

import * as gp50 from "../core/gp50-names.js";
import * as gp200 from "../core/gp200-names.js";
import { fromNibbles, sameBytes, u16 } from "../core/bytes.js";

const nameField = (name) => Array.from({ length: 16 }, (_, i) => (i < name.length ? name.charCodeAt(i) : 0));

class FakePedal {
  constructor() {
    this.sent = [];
    this.faults = []; // one per request, in order: "silent", "corrupt", "missing" or null
    this.dead = false; // true: answers nothing more
    this.input = { onmidimessage: null };
    this.output = { send: (msg) => this._onSend(msg) };
  }

  _onSend(msg) {
    this.sent.push(msg);
    const fault = this.dead ? "silent" : this.faults.shift();
    let replies = this.reply(msg);
    if (fault === "silent") replies = [];
    if (fault === "missing") replies = replies.filter((_, i) => i !== 1);
    if (fault === "corrupt") replies = replies.map((r) => Uint8Array.from(r, (b, i) => (i === 14 ? b ^ 1 : b)));
    setTimeout(() => replies.forEach((data) => this.input.onmidimessage?.({ data })), 0);
  }
}

export class FakeGp50 extends FakePedal {
  constructor() {
    super();
    this.irs = Array.from({ length: 20 }, (_, i) => ({ flag: 1, name: `User IR ${i + 1}` }));
    this.snapTones = Array.from({ length: 80 }, (_, i) => ({ flag: 1, name: i < 50 ? `Factory ${i + 1}` : `Empty ${i - 49}` }));
  }

  load(kind, number, name) { this[kind === "ir" ? "irs" : "snapTones"][number - 1] = { flag: 0, name }; }

  reply(msg) {
    const { payload } = gp50.parseFrame(msg);
    const table = { 0x20: this.irs, 0x24: this.snapTones }[payload[1]];
    const data = payload[1] === 0x10
      ? [2, 1, 1, 0, 9, 1, 1, 4, 0, 0, 1, 1, 0]
      : [...table.map((p) => p.flag), ...table.flatMap((p) => nameField(p.name))];
    const all = [0x12, payload[1], ...data];
    const total = Math.ceil(all.length / 19);
    return Array.from({ length: total }, (_, i) => gp50.buildFrame(total, i, all.slice(i * 19, (i + 1) * 19)));
  }
}

export class FakeGp200 extends FakePedal {
  constructor() {
    super();
    this.type = 2;
    this.irs = Array.from({ length: 20 }, () => ({ flag: 1, name: "User IR", sum: 0 }));
    this.snapTones = Array.from({ length: 10 }, () => ({ flag: 1, name: "", sum: 0 }));
  }

  load(kind, number, name, sum = 0) { this[kind === "ir" ? "irs" : "snapTones"][number - 1] = { flag: 0, name, sum }; }

  reply(msg) {
    if (sameBytes(msg, gp200.REQUESTS.editorMode)) return [];
    const content = fromNibbles(Array.from(msg).slice(13, -1));
    const type = u16(content, 0);
    if (type === 0x2001) return [gp200.buildMessage(0x12, gp200.buildRecord(type, [1, 0, this.type, 0]))];
    const i = u16(content, 4);
    const p = (type === 0x1009 ? this.irs : this.snapTones)[i];
    const name = nameField(p.name);
    if (type === 0x1009 && p.flag === 1) name.splice(12, 4, 0xd0, 0xa3, 0x3d, 0x80); // leftovers our pedal sends after "User IR"
    const sum = [0, 8, 16, 24].map((s) => (p.sum >>> s) & 0xff);
    return [gp200.buildMessage(0x12, gp200.buildRecord(type, [i, 0, p.flag, 0, ...sum, ...name]))];
  }
}

/** Stands in for the browser's MIDI access; `pedals` lets the console load more files. */
export function fakeMidiAccess() {
  const a = new FakeGp50();
  a.load("ir", 1, "Mesa 4x12");
  a.load("snapTone", 51, "PNPTFREVH5");
  const b = new FakeGp200();
  b.load("ir", 1, "YA HWAT 412 FN5");
  b.load("snapTone", 6, "<b>Fuzz</b> & co");
  const port = (name, p) => Object.assign(p, { name, state: "connected", open: async () => {}, close: async () => {} });
  const access = { inputs: new Map(), outputs: new Map() };
  for (const [name, pedal] of [["GP-50", a], ["GP-200", b]]) {
    access.inputs.set(name, port(name, pedal.input));
    access.outputs.set(name, port(name, pedal.output));
  }
  return Object.assign(access, { pedals: { gp50: a, gp200: b } });
}
