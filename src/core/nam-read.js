// Reads a NAM file and says in plain words why one can't be used. Quick, so a
// file is checked when it's added; the slow conversion is in nam-convert.js.

import { parseNam } from "../vendor/gp200-studio/nam/index.js";

const MIN_RATE = 8000, MAX_RATE = 384000; // the same as for WAV files

/** The converter's own wording talks of "rendering"; the user only wants to know whether the file can be used. */
function plainReason({ architecture, reason }) {
  if (architecture === null) return "This isn't a NAM file.";
  const kind = /^This model type can't be rendered here \((.+)\)\./.exec(reason);
  if (kind) return `This kind of NAM isn't supported (${kind[1]}). Only WaveNet NAMs (A1 and A2) are.`;
  return `This NAM can't be used. ${reason.replace(/^This model type can't be rendered here: /, "").replaceAll("rendered here", "used")}`;
}

/** Parses the file; throws, saying why, if it can't be used. */
export function readNam(text) {
  let model;
  try {
    model = parseNam(text);
  } catch (e) {
    throw new Error("This NAM file is damaged or cut short.", { cause: e });
  }
  if (!model.info.usable) throw new Error(plainReason(model.info));
  const rate = model.info.sampleRate;
  if (rate < MIN_RATE || rate > MAX_RATE) throw new Error(`This NAM can't be used. Its sample rate (${rate}) makes no sense.`);
  return model;
}
