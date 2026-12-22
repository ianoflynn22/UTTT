// Sound effects made from scratch, so there is nothing to license. Mono, 48 kHz.
export const RATE = 48000;

type Shape = (t: number, dur: number) => number;
const tone = (dur: number, f: Shape): Float32Array =>
  Float32Array.from({ length: Math.round(dur * RATE) }, (_, i) => f(i / RATE, dur));
const sin = (f: number, t: number) => Math.sin(2 * Math.PI * f * t);

/** A soft wooden knock with a pitch. */
const knock = (freq: number, gain = 0.5, tail = 22) =>
  tone(
    0.28,
    (t) =>
      gain *
      Math.exp(-t * tail) *
      (sin(freq, t) + 0.35 * sin(freq * 2.76, t) * Math.exp(-t * 40)) *
      Math.min(1, t * 900),
  );

function chord(notes: number[], gap: number, gain: number, tail: number): Float32Array {
  const len = notes.length * gap + 1.1;
  return tone(len, (t) => {
    let v = 0;
    notes.forEach((n, i) => {
      const u = t - i * gap;
      if (u > 0)
        v +=
          Math.min(1, u * 400) *
          Math.exp(-u * tail) *
          (sin(n, u) + 0.25 * sin(n * 2, u) + 0.1 * sin(n * 3, u));
    });
    return (gain * v) / 1.6;
  });
}

let seed = 1;
const noise = () => {
  seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
  return seed / 2147483648 - 1;
};

function whoosh(): Float32Array {
  seed = 1;
  let low = 0;
  return tone(0.42, (t, d) => {
    const p = t / d;
    const k = 0.03 + 0.22 * Math.sin(Math.PI * p);
    low += k * (noise() - low);
    return 0.55 * low * Math.sin(Math.PI * p) ** 2;
  });
}

export const SFX = {
  X: knock(392, 0.55),
  O: knock(294, 0.55),
  "+": chord([523, 784, 1047], 0.05, 0.3, 9),
  tick: knock(1175, 0.16, 60),
  send: whoosh(),
  claim: chord([392, 587], 0.08, 0.35, 7),
  claimO: chord([294, 440], 0.08, 0.35, 7),
  win: chord([392, 494, 587, 784, 988], 0.085, 0.4, 3.6),
  lose: chord([330, 311, 262, 196], 0.15, 0.4, 5),
  rewind: tone(
    0.45,
    (t, d) =>
      0.16 * sin(900 - 1400 * t, t) * Math.sin((Math.PI * t) / d) * (0.6 + 0.4 * sin(22, t)),
  ),
};
export type Sfx = keyof typeof SFX;

export interface Cue {
  at: number;
  pcm: Float32Array;
  gain: number;
}

/** Mix the cues into a 16-bit mono WAV of the given length. */
export function mixdown(cues: Cue[], seconds: number): Buffer {
  const n = Math.round(seconds * RATE);
  const out = new Float32Array(n);
  for (const c of cues) {
    const start = Math.round(c.at * RATE);
    for (let i = 0; i < c.pcm.length && start + i < n; i++) out[start + i]! += c.pcm[i]! * c.gain;
  }
  // Turn the whole mix down if it would clip, so nothing distorts.
  const peak = out.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
  const level = peak > 0.95 ? 0.95 / peak : 1;
  const wav = Buffer.alloc(44 + n * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + n * 2, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(RATE, 24);
  wav.writeUInt32LE(RATE * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) wav.writeInt16LE(Math.round(out[i]! * level * 32767), 44 + i * 2);
  return wav;
}
