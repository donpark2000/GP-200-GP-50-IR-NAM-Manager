// Asks a pedal one thing at a time over a Web MIDI port pair (or a fake).
// Asks again only after a timeout or a failed check, up to 3 tries in all
// (rule C7); after that it throws, and the caller stops (rule C10).

import { toHex } from "./bytes.js";

/** Working values from the Patch Manager's runs on both our pedals. */
export const TIMING = Object.freeze({ timeoutMs: 2500, gapMs: 50, quietMs: 1000 });
export const TRIES = 3;

const sleep = (ms) => (ms > 0 ? new Promise((r) => setTimeout(r, ms)) : null);

export class Reader {
  /** @param {(msg: Uint8Array) => boolean} mayBeSent the pedal's list of allowed messages */
  constructor({ input, output, log, mayBeSent, timing = TIMING }) {
    Object.assign(this, { input, output, log, mayBeSent, timing });
    this.rereads = 0;
    this.onMessage = null;
    this.lastRx = 0;
    input.onmidimessage = (e) => {
      this.lastRx = performance.now();
      this.log.debug(`<- ${toHex(e.data)}`);
      this.onMessage?.(e.data);
    };
  }

  close() { this.input.onmidimessage = null; }

  /** The only way out to the pedal. */
  send(msg) {
    if (!this.mayBeSent(msg)) throw new Error(`Refused to send (not on the read-only list): ${toHex(msg)}`);
    this.log.debug(`-> ${toHex(msg)}`);
    this.output.send(msg);
  }

  /** @param {() => {push: Function, progress: Function}} newReply makes a fresh collector for each try */
  async ask(what, msg, newReply) {
    for (let attempt = 1; ; attempt++) {
      try {
        const data = await this._try(msg, newReply());
        await sleep(this.timing.gapMs);
        return data;
      } catch (e) {
        if (!e.retry) throw e;
        this.log.warn(`${what}, try ${attempt} of ${TRIES}: ${e.message}`);
        if (attempt === TRIES) throw new Error(`${what}: ${e.message}, ${TRIES} times`);
        this.rereads++;
        await this._untilQuiet();
      }
    }
  }

  _try(msg, reply) {
    return new Promise((resolve, reject) => {
      const end = (settle, value) => {
        clearTimeout(timer);
        this.onMessage = null;
        settle(value);
      };
      const retry = (text) => end(reject, Object.assign(new Error(text), { retry: true }));
      const timer = setTimeout(() => retry(`${reply.progress()} within ${this.timing.timeoutMs} ms`), this.timing.timeoutMs);
      this.onMessage = (m) => {
        if (m[0] !== 0xf0) return; // ordinary MIDI, such as a patch change
        try {
          const got = reply.push(m);
          if (got === "ignored") this.log.debug("   (not part of the reply)");
          else if (got) end(resolve, got);
        } catch (e) {
          retry(e.message);
        }
      };
      try {
        this.send(msg);
      } catch (e) {
        end(reject, e);
      }
    });
  }

  /** So the rest of a failed reply can't be taken for the next one's. */
  async _untilQuiet() {
    const since = performance.now();
    for (;;) {
      const wait = Math.max(this.lastRx, since) + this.timing.quietMs - performance.now();
      if (wait <= 0) return;
      await sleep(wait);
    }
  }
}
