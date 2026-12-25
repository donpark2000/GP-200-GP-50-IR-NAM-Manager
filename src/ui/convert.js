// Converts files for the pedal. A NAM takes most of a minute, so it runs in a
// worker, and the result is kept until the page closes.

import { convertIr } from "../core/ir-convert.js";
import { sha256 } from "../core/store.js";

const done = new Map();

export async function convert(pedal, kind, bytes, onProgress) {
  if (kind === "ir") return convertIr(pedal, bytes).data;
  const key = `${pedal} ${await sha256(bytes)}`;
  if (!done.has(key)) done.set(key, await inWorker(pedal, new TextDecoder().decode(bytes), onProgress));
  return done.get(key);
}

function inWorker(pedal, text, onProgress) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./convert-worker.js", import.meta.url), { type: "module" });
    const end = (settle, value) => { worker.terminate(); settle(value); };
    worker.onmessage = ({ data }) => {
      if (data.progress !== undefined) onProgress(data.progress);
      else if (data.error) end(reject, new Error(data.error));
      else end(resolve, data.result);
    };
    worker.onerror = (e) => end(reject, new Error(e.message ? `The converter stopped: ${e.message}`
      : "The converter couldn't be loaded, so nothing was sent to the pedal. Reload the page and try again."));
    worker.postMessage({ pedal, text });
  });
}
