// NAM file -> the SnapTone data a pedal takes. The fitting is gp200-studio's
// (src/vendor); its author measured what the GP-200 does with the data. That the
// GP-50 does the same with a shorter filter is our assumption.

import { DEFAULT_HYPOTHESIS } from "../vendor/gp200-studio/snaptone/hypothesis.js";
import { evaluateQuality, renderValidation } from "../vendor/gp200-studio/snaptone/quality.js";
import { fitSnapTone } from "../vendor/gp200-studio/snaptone/fit.js";
import { namTarget } from "../vendor/gp200-studio/snaptone/target.js";
import { readNam } from "./nam-read.js";
import { buildSnapToneData, LONG_FILTER, snapToneProblem } from "./snaptone-data.js";

const CHECK_LEVELS_DB = [-30, -15, -3];

/**
 * Why a fitted result mustn't be loaded, or null: only what no real NAM gives.
 * Ten real ones peak at 0.3 to 1.6 (1 is full level). A poor match is no reason:
 * two of those ten match poorly (journal 2026-12-24, "Bad files").
 */
export function resultProblem({ maxTarget, maxOutput }) {
  if (!(maxTarget > 1e-4)) return "This NAM makes no sound.";
  if (!(maxOutput < 10)) return "This NAM is far too loud, so the file is probably damaged.";
  return null;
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
  const bad = resultProblem(report);
  if (bad) throw new Error(bad);
  const data = buildSnapToneData(pedal, params);
  const problem = snapToneProblem(pedal, data);
  if (problem) throw new Error(`The converted NAM failed its own check: ${problem}`);
  const quality = closeness(model, params);
  onProgress(1);
  return { data, params, quality, warnings: [...report.warnings] };
}
