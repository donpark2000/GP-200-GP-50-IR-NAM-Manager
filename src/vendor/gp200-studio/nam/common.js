// From kabir0st/gp200-studio (GPL-3.0-only), commit 9c2b40c, src/core/nam/common.ts,
// types removed by tools/vendor-converter.js. See ../NOTICE.md.
/**
 * Shared helpers for the NAM model reader and renderers.
 *
 * Parts of this file (the version check) follow shared/nam.ts of VLTN-Tone-Studio
 * (GPL-3.0), which in turn follows NeuralAmpModelerCore (MIT, Copyright (c) 2023
 * Steven Atkinson). This project is GPL-3.0-only.
 */



export const isObject = (v         )            =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * A file that is valid JSON and looks like a NAM model, but that this renderer
 * can't run. The message is plain English and meant to be shown to the user.
 */
export class NamUnsupportedError extends Error {
  constructor(reason        ) {
    super(reason);
    this.name = 'NamUnsupportedError';
  }
}

/** The file is not a NAM file at all (not JSON, or not a JSON object). */
export class NamFileError extends Error {
  constructor(message        ) {
    super(message);
    this.name = 'NamFileError';
  }
}

/** Frames per processing block. Both renderers accept any size up to this at once. */
export const BLOCK = 1024;

/**
 * A stateful renderer. Feed it consecutive blocks of the input signal and it
 * writes the matching output, remembering the model's history in between, so a
 * worker can stream a long file and report progress.
 */









/** NAM core's CoreVersionSupportChecker: x.y.z, at least 0.5.0, at most 0.7.x. */
export function checkCoreVersion(version         , what = 'file')         {
  const v = typeof version === 'string' ? version : '';
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v);
  if (!m) throw new NamUnsupportedError(`This ${what} has no NAM version number.`);
  const major = Number(m[1]);
  const minor = Number(m[2]);
  if (major !== 0 || minor < 5 || minor > 7) {
    throw new NamUnsupportedError(`NAM ${v} ${what}s can't be rendered here (versions 0.5 to 0.7 only).`);
  }
  return v;
}

/** Weights as a number list, or a plain-English refusal. */
export function readWeights(raw         )           {
  if (!Array.isArray(raw) || raw.length === 0) throw new NamUnsupportedError('This model has no weights.');
  for (let i = 0; i < raw.length; i++) {
    if (typeof raw[i] !== 'number' || !Number.isFinite(raw[i])) {
      throw new NamUnsupportedError('This model has a weight that is not a number.');
    }
  }
  return raw            ;
}

/** Hands out consecutive slices of a weight list as float32, NAM core's set_weights_ order. */
export class WeightReader {
          pos = 0;
                   weights          ;
  constructor(weights          ) {
    this.weights = weights;
  }
  take(n        )               {
    if (this.pos + n > this.weights.length) {
      throw new NamUnsupportedError('This model has fewer weights than its layers need.');
    }
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) out[i] = this.weights[this.pos + i];
    this.pos += n;
    return out;
  }
  get remaining()         {
    return this.weights.length - this.pos;
  }
}
