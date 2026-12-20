/**
 * Pure, deterministic acoustic Foley DSP sample generators (framework-independent).
 * Produces warm pink noise, deep brown rumble noise, stereo concert-hall impulse responses,
 * and tissue-paper rustle / firework crackle envelopes free of harsh digital/white-noise artifacts.
 */

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

/**
 * Generates a normalized Paul Kellet 7-pole pink noise buffer (-3 dB/octave warm spectrum).
 * Sounds dramatically softer, richer, and more natural than harsh white noise for paper, air,
 * silk parachutes, and distant firework explosions.
 */
export function generatePinkNoiseSamples(length: number, seed = 202701): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.max(0, Math.floor(length)));
  const rand = createSeededRandom(seed);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  let maxAbs = 0.0001;

  for (let i = 0; i < out.length; i++) {
    const white = rand() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    const sample = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
    b6 = white * 0.115926;
    out[i] = sample;
    const abs = Math.abs(sample);
    if (abs > maxAbs) maxAbs = abs;
  }

  // Peak-normalize safely to 0.92 so downstream gains stay predictable
  const scale = 0.92 / maxAbs;
  for (let i = 0; i < out.length; i++) {
    out[i] *= scale;
  }
  return out;
}

/**
 * Generates deep sub-bass brown noise (-6 dB/octave) for realistic distant firework rumble.
 */
export function generateBrownNoiseSamples(length: number, seed = 202709): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.max(0, Math.floor(length)));
  const rand = createSeededRandom(seed);
  let lastOut = 0;
  let maxAbs = 0.0001;

  for (let i = 0; i < out.length; i++) {
    const white = rand() * 2 - 1;
    lastOut = (lastOut + 0.028 * white) / 1.028;
    out[i] = lastOut;
    const abs = Math.abs(lastOut);
    if (abs > maxAbs) maxAbs = abs;
  }

  const scale = 0.9 / maxAbs;
  for (let i = 0; i < out.length; i++) {
    out[i] *= scale;
  }
  return out;
}

/**
 * Generates a warm darkened stereo room/hall impulse response for realistic convolution reverb.
 * Progressive one-pole low-pass damping ensures high frequencies decay faster than warm mids,
 * just like wood, velvet drapery, and Parisian stone acoustics.
 */
export function generateWarmHallImpulse(
  sampleRate: number,
  durationSec = 2.4,
  seed = 202755
): { left: Float32Array<ArrayBuffer>; right: Float32Array<ArrayBuffer> } {
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const left = new Float32Array(length);
  const right = new Float32Array(length);
  const rand = createSeededRandom(seed);

  let lpL = 0;
  let lpR = 0;
  for (let i = 0; i < length; i++) {
    const t = i / length;
    // Smooth warm early onset fade-in (prevents abrupt slapback) + lush exponential decay
    const attack = Math.min(1, i / Math.max(1, sampleRate * 0.014));
    const decay = Math.pow(1 - t, 2.75);
    const env = attack * decay;

    // Progressive darkening filter coefficient: gets silkier deeper into the tail
    const damp = 0.28 + t * 0.56;
    const nL = (rand() * 2 - 1) * env;
    const nR = (rand() * 2 - 1) * env;
    lpL = lpL * damp + nL * (1 - damp);
    lpR = lpR * damp + nR * (1 - damp);

    left[i] = lpL;
    right[i] = lpR;
  }

  // Gentle early reflections from a warm wooden hall
  const reflections: Array<{ ms: number; gainL: number; gainR: number }> = [
    { ms: 19, gainL: 0.28, gainR: 0.12 },
    { ms: 31, gainL: 0.11, gainR: 0.24 },
    { ms: 47, gainL: 0.16, gainR: 0.14 },
  ];
  for (const ref of reflections) {
    const idx = Math.floor((ref.ms / 1000) * sampleRate);
    if (idx >= 0 && idx < length) {
      left[idx] += ref.gainL * 0.35;
      right[idx] += ref.gainR * 0.35;
    }
  }

  return { left, right };
}

/**
 * Generates an organic multi-peak tissue-paper rustle amplitude envelope for realistic gift opening.
 */
export function buildCrackleSchedule(
  count: number,
  spreadSec: number,
  seed = 202788
): Array<{ delaySec: number; freqHz: number; gain: number; durationSec: number }> {
  const rand = createSeededRandom(seed);
  const events: Array<{ delaySec: number; freqHz: number; gain: number; durationSec: number }> = [];
  for (let i = 0; i < count; i++) {
    const norm = Math.pow(rand(), 1.35);
    events.push({
      delaySec: Number((0.06 + norm * spreadSec).toFixed(4)),
      freqHz: Math.round(1450 + rand() * 2650),
      gain: Number((0.055 + (1 - norm) * 0.09 * rand()).toFixed(4)),
      durationSec: Number((0.018 + rand() * 0.032).toFixed(4)),
    });
  }
  return events.sort((a, b) => a.delaySec - b.delaySec);
}
