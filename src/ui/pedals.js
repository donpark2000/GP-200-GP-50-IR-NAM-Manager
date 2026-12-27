// Which pedals are connected, and opening one for a job.

import { PEDALS } from "../core/name-check.js";

export class Pedals {
  constructor({ log, fake, onChange }) {
    Object.assign(this, { log, fake, onChange, access: null });
  }

  async start() {
    if (this.access) return;
    if (this.fake) {
      this.access = (await import("../dev/fake-pedals.js")).fakeMidiAccess();
      Object.assign(window, { fakePedals: this.access.pedals, fakeMidi: this.access });
    } else {
      if (!navigator.requestMIDIAccess) throw new Error("This browser can't reach MIDI devices. Use Edge or Chrome.");
      try {
        this.access = await navigator.requestMIDIAccess({ sysex: true });
      } catch (e) {
        throw new Error(`The browser blocked MIDI. Allow MIDI devices for this site, then try again. (${e.name})`);
      }
    }
    this.watch();
    this.log.info(`MIDI ports: ${[...this.access.inputs.values()].map((p) => `"${p.name}" (${p.state})`).join(", ") || "none"}`);
  }

  /** Tells onChange which models' ports came or went. A second pedal of a model counts too: with two, or once
   * one of two is gone, nothing says that the one left is the one that was read. */
  watch() {
    const count = () => Object.keys(PEDALS).map((m) => [m, `${this._ports(m, this.access.inputs).length}/${this._ports(m, this.access.outputs).length}`]);
    let seen = new Map(count());
    this.access.onstatechange = () => { // also comes when a port is only opened or closed
      const now = count();
      const changed = now.filter(([m, n]) => n !== seen.get(m)).map(([m]) => m);
      seen = new Map(now);
      if (changed.length) this.onChange(changed);
    };
  }

  _ports(model, ports) { return [...ports.values()].filter((p) => p.state === "connected" && PEDALS[model].isPort(p.name)); }

  connected() {
    if (!this.access) return [];
    return Object.keys(PEDALS).filter((m) => this._ports(m, this.access.inputs).length && this._ports(m, this.access.outputs).length);
  }

  /** Two or more of one model: the pedals say nothing that tells them apart. */
  several(model) {
    return this._ports(model, this.access?.inputs ?? new Map()).length > 1 || this._ports(model, this.access?.outputs ?? new Map()).length > 1;
  }

  /** Runs job({ input, output }) with the pedal's ports open. */
  async use(model, job) {
    const inputs = this._ports(model, this.access?.inputs ?? new Map());
    const outputs = this._ports(model, this.access?.outputs ?? new Map());
    if (!inputs.length || !outputs.length) throw new Error(`No ${model} found. Check that it's on and connected by USB.`);
    if (this.several(model)) throw new Error(`Two ${model}s are connected, and the app can't tell them apart. Unplug one, then connect again.`);
    const ports = { input: inputs[0], output: outputs[0] };
    try {
      await ports.input.open();
      await ports.output.open();
      return await job(ports);
    } finally {
      await Promise.allSettled([ports.input.close(), ports.output.close()]);
    }
  }
}
