// From kabir0st/gp200-studio (GPL-3.0-only), commit 9c2b40c, src/core/nam/index.ts,
// types removed by tools/vendor-converter.js. See ../NOTICE.md.
/**
 * NAM model import: parse a .nam file's text and render audio through the model,
 * in plain TypeScript (browser, Web Worker or node). See namFile.ts, wavenet.ts
 * and a2.ts for the sources this ports (VLTN-Tone-Studio, GPL-3.0; the formats
 * and reference arithmetic are NeuralAmpModelerCore, MIT, Copyright (c) 2023
 * Steven Atkinson). This project is GPL-3.0-only.
 */
import { A2Renderer } from './a2.js';
import { BLOCK, NamUnsupportedError,                  } from './common.js';

import { A1Renderer } from './wavenet.js';

export { parseNam, DEFAULT_MODEL_RATE } from './namFile.js';

export { NamFileError, NamUnsupportedError, BLOCK } from './common.js';


/**
 * A stateful renderer for a usable model, for streaming from a worker: call
 * `process(block, out)` with consecutive blocks of at most BLOCK frames at the
 * model's sample rate. Throws NamUnsupportedError if the model isn't usable.
 */
export function createRenderer(model          )              {
  if (model.family === 'A1') return new A1Renderer(model.a1, model.info.sampleRate);
  if (model.family === 'A2') return new A2Renderer(model.a2, model.info.sampleRate);
  throw new NamUnsupportedError(model.info.reason);
}

/**
 * Render `input` (at the model's sample rate, `model.info.sampleRate`) through
 * the model. The result has the same length. `onProgress` gets the fraction done.
 */
export function renderNam(model          , input              , onProgress                             )               {
  const renderer = createRenderer(model);
  const out = new Float32Array(input.length);
  for (let s = 0; s < input.length; s += BLOCK) {
    const end = Math.min(s + BLOCK, input.length);
    renderer.process(input.subarray(s, end), out.subarray(s, end));
    if (onProgress && (s / BLOCK) % 64 === 0) onProgress(s / input.length);
  }
  onProgress?.(1);
  return out;
}
