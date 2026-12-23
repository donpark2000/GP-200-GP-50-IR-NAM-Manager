// Loads one IR or SnapTone onto a pedal and checks what the pedal says after.
// The write rules (W1-W7, journal 2026-12-23) are kept here.

import { sameBytes, toHex } from "./bytes.js";
import { compareReads, placeLabel, readNames } from "./name-check.js";
import { buildUpload, gp200Result, gp50Ack, readUpload } from "./uploads.js";

export const UPLOAD_TIMING = Object.freeze({
  ackMs: 3000, // GP-50, per frame; Valeton's own software waits this long (VLTN)
  gapMs: 10, // GP-200, between messages (gp200-studio, measured)
  resultMs: 8000, // GP-200, for "stored"
  settleMs: 1000, // before asking anything after an upload
});
const TRIES = 3; // per GP-50 frame
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Resolves with the first answer `pick` doesn't call null, or null after `ms`. */
function answer(input, pick, ms, log) {
  let timer;
  return new Promise((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
    input.onmidimessage = ({ data }) => {
      log.debug(`<- ${toHex(data)}`);
      const got = pick(data);
      if (got !== null) resolve(got);
    };
  }).finally(() => { clearTimeout(timer); });
}

async function sendGp50(messages, { input, output, log, timing, onProgress }) {
  for (const [i, msg] of messages.entries()) {
    for (let attempt = 1; ; attempt++) {
      const reply = answer(input, gp50Ack, timing.ackMs, log);
      log.debug(`-> ${toHex(msg)}`);
      output.send(msg);
      const ok = await reply;
      if (ok) break;
      const what = `frame ${i + 1} of ${messages.length} ${ok === null ? "not answered" : "refused"}`;
      log.warn(`${what}, try ${attempt} of ${TRIES}`);
      if (attempt === TRIES) throw new Error(`The GP-50 stopped taking the file (${what}).`);
    }
    onProgress((i + 1) / messages.length);
  }
}

async function sendGp200(messages, item, { input, output, log, timing, onProgress }) {
  const reply = answer(input, (m) => gp200Result(item.kind, item.number, m), messages.length * timing.gapMs * 4 + timing.resultMs, log);
  for (const [i, msg] of messages.entries()) {
    log.debug(`-> ${toHex(msg)}`);
    output.send(msg);
    onProgress((i + 1) / messages.length);
    await sleep(timing.gapMs);
  }
  const status = await reply;
  if (status !== 1) throw new Error(status === null ? "The GP-200 didn't confirm the file." : `The GP-200 refused the file (code ${status}).`);
}

/**
 * One upload. `before` is a full read just made. Never throws for a pedal
 * problem: `ok` is true only if the pedal took it, shows the name, and nothing
 * else changed; `after` is what the pedal holds now, or null if it can't be read.
 */
export async function upload(pedal, item, before, { input, output, log, timing = UPLOAD_TIMING, readTiming, onProgress = () => {} }) {
  const label = placeLabel(item);
  const messages = buildUpload(pedal, item);
  const check = readUpload(pedal, messages);
  if (check.kind !== item.kind || check.number !== item.number || check.name !== item.name || !sameBytes(check.data, item.data)) {
    throw new Error("Not sent: the messages don't match the file");
  }
  if (before?.pedal !== pedal || before.error) throw new Error("Not sent: read the pedal first");
  log.info(`${pedal}: loading "${item.name}" into ${label}, ${messages.length} messages`);
  const t0 = performance.now();
  let problem = null;
  try {
    await (pedal === "GP-50" ? sendGp50(messages, { input, output, log, timing, onProgress })
      : sendGp200(messages, item, { input, output, log, timing, onProgress }));
  } catch (e) {
    problem = e.message;
    log.error(`${label}: ${problem}`);
  } finally {
    input.onmidimessage = null;
  }
  const ms = Math.round(performance.now() - t0);
  await sleep(timing.settleMs);
  const after = await readNames(pedal, { input, output, log, timing: readTiming });
  if (after.error) return { ok: false, problem: problem ?? "The pedal took the file, but couldn't be read afterwards.", sent: !problem, after: null, others: [], ms };

  const now = after.places.find((p) => p.kind === item.kind && p.number === item.number);
  const others = compareReads(before, after).changes.filter((c) => c.after !== now);
  if (!problem && (now.state !== "loaded" || now.name !== item.name)) problem = `${label} shows "${now.name}" instead of "${item.name}".`;
  if (others.length) problem = `${problem ? `${problem} ` : ""}Other places changed too: ${others.map((c) => placeLabel(c.after)).join(", ")}.`;
  log.info(`${label}: ${problem ?? "loaded and checked"} (${(ms / 1000).toFixed(1)} s to send)`);
  return { ok: !problem, problem, sent: true, after, others, ms };
}
