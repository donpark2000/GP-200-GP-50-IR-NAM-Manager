// NAM file -> the SnapTone data a pedal takes. The fitting is gp200-studio's
// (src/vendor); its author measured what the GP-200 does with the data. That the
// GP-50 does the same with a shorter filter is our assumption.

import { parseNam } from "../vendor/gp200-studio/nam/index.js";
import { DEFAULT_HYPOTHESIS } from "../vendor/gp200-studio/snaptone/hypothesis.js";
import { evaluateQuality, renderValidation } from "../vendor/gp200-studio/snaptone/quality.js";
import { fitSnapTone } from "../vendor/gp200-studio/snaptone/fit.js";
import { namTarget } from "../vendor/gp200-studio/snaptone/target.js";
import { buildSnapToneData, LONG_FILTER, snapToneProblem } from "./snaptone-data.js";

/** Saved with each upload, so a later converter can be told apart. Change it when results change. */
export const NAM_CONVERTER = "gp200-studio 9c2b40c";
const CHECK_LEVELS_DB = [-30, -15, -3];

/** Parses the file; throws, saying why, if it can't be converted. */
export function readNam(text) {
  const model = parseNam(text);
  if (!model.info.usable) throw new Error(model.info.reason);
  return model;
}

/** How close SnapTone filters come to the NAM, in our model of the pedal: error in dB per input level, lower is closer. */
export function closeness(model, params) {
  const checks = renderValidation(namTarget(model), DEFAULT_HYPOTHESIS, CHECK_LEVELS_DB);
  return evaluateQuality(checks, params, DEFAULT_HYPOTHESIS).levels
    .map((l) => ({ inputDb: l.peakDb, errorDb: l.all.esrDb, levelDb: l.all.levelDiffDb, verdict: l.verdict }));
}

export function convertNam(pedal, text, onProgress = () => {}) {
  const model = readNam(text);
  const { params, report } = fitSnapTone(model, DEFAULT_HYPOTHESIS, { arr2Taps: LONG_FILTER[pedal] }, (f) => onProgress(0.8 * f));
  const data = buildSnapToneData(pedal, params);
  const problem = snapToneProblem(pedal, data);
  if (problem) throw new Error(`The converted NAM failed its own check: ${problem}`);
  const quality = closeness(model, params);
  onProgress(1);
  return { data, params, quality, warnings: [...report.warnings] };
}
