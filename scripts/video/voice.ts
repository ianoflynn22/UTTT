// Narration for the tutorials, using Kokoro: an open (Apache 2.0) voice that runs on the machine
// itself, so there is no account, key or fee. The model (about 330 MB) downloads on first use.
import { RATE } from "./sound";

const VOICE = process.env["VOICE"] || "af_heart";
const SPEED = 1.05;

type Engine = {
  generate(
    text: string,
    o: { voice: string; speed: number },
  ): Promise<{ audio: Float32Array; sampling_rate: number }>;
};
let engine: Promise<Engine> | null = null;

async function load(): Promise<Engine> {
  const { KokoroTTS } = await import("kokoro-js");
  return (await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", {
    dtype: "fp32", // the smaller versions of the model add an audible rasp
    device: "cpu",
  })) as unknown as Engine;
}

/** Spelling that makes the voice say names properly. */
const spoken = (t: string) =>
  t.replace(/utttplus\.com/gi, "U T T T plus dot com").replace(/tic-tac-toe/gi, "tic tac toe");

/** Trim silence at both ends so lines sit tight against the action. */
function trim(a: Float32Array): Float32Array {
  let i = 0;
  let j = a.length;
  while (i < j && Math.abs(a[i]!) < 0.01) i++;
  while (j > i && Math.abs(a[j - 1]!) < 0.01) j--;
  return a.subarray(Math.max(0, i - 400), Math.min(a.length, j + 1600));
}

/** Raise the sample rate with a windowed-sinc filter. Joining samples with straight lines sounds harsh. */
export function resample(src: Float32Array, from: number, to: number): Float32Array {
  const taps = 24;
  return Float32Array.from({ length: Math.floor((src.length * to) / from) }, (_, i) => {
    const x = (i * from) / to;
    const mid = Math.floor(x);
    let sum = 0;
    for (let k = mid - taps + 1; k <= mid + taps; k++) {
      const d = x - k;
      const sinc = d === 0 ? 1 : Math.sin(Math.PI * d) / (Math.PI * d);
      sum += (src[k] ?? 0) * sinc * (0.5 + 0.5 * Math.cos((Math.PI * d) / (taps + 1)));
    }
    return sum;
  });
}

export async function speak(text: string): Promise<Float32Array> {
  engine ??= load();
  const { audio, sampling_rate } = await (
    await engine
  ).generate(spoken(text), { voice: VOICE, speed: SPEED });
  const src = trim(audio);
  return resample(src, sampling_rate, RATE);
}
