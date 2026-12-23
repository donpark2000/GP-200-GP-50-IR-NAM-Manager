// From kabir0st/gp200-studio (GPL-3.0-only), commit 9c2b40c, src/core/snaptone/target.ts,
// types removed by tools/vendor-converter.js. See ../NOTICE.md.
/**
 * The thing a SnapTone is fitted to: any function from an input signal to an output
 * signal at a known sample rate. A NAM model is the real case; tests use a fake one.
 */
import { renderNam,               } from '../nam/index.js';
import { resample } from './resample.js';








/** Target backed by a NAM model (throws NamUnsupportedError if the model is not usable). */
export function namTarget(model          )            {
  return {
    sampleRate: model.info.sampleRate,
    render: (input, onProgress) => renderNam(model, input, onProgress),
  };
}

/**
 * Run `signal` (at `rate`, the hypothesis rate) through the target, resampling to the
 * target's rate and back when they differ. Result: float64, same length as `signal`.
 */
export function renderThrough(target           , signal              , rate        , onProgress                             )               {
  if (rate === target.sampleRate) {
    const out = target.render(signal, onProgress);
    return Float64Array.from(out);
  }
  const up = resample(signal, rate, target.sampleRate);
  const f32 = Float32Array.from(up);
  const rendered = target.render(f32, onProgress);
  const back = resample(rendered, target.sampleRate, rate);
  const out = new Float64Array(signal.length);
  out.set(back.subarray(0, Math.min(back.length, out.length)));
  return out;
}
