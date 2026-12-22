// Narration for the tutorials, using Kokoro: an open (Apache 2.0) voice that runs on the machine
// itself, so there is no account, key or fee. The model (about 90 MB) downloads on first use.
import { RATE } from "./sound";

const VOICE = "bm_george";
const SPEED = 1.08;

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
    dtype: "q8",
    device: "cpu",
  })) as unknown as Engine;
}

/** Spelling that makes the voice say names properly. */
const spoken = (t: string) =>
  t.replace(/utttplus\.com/gi, "U triple T plus dot com").replace(/tic-tac-toe/gi, "tic tac toe");

/** Trim silence at both ends so lines sit tight against the action. */
function trim(a: Float32Array): Float32Array {
  let i = 0;
  let j = a.length;
  while (i < j && Math.abs(a[i]!) < 0.01) i++;
  while (j > i && Math.abs(a[j - 1]!) < 0.01) j--;
  return a.subarray(Math.max(0, i - 400), Math.min(a.length, j + 1600));
}

export async function speak(text: string): Promise<Float32Array> {
  engine ??= load();
  const { audio, sampling_rate } = await (
    await engine
  ).generate(spoken(text), { voice: VOICE, speed: SPEED });
  const src = trim(audio);
  const ratio = sampling_rate / RATE;
  return Float32Array.from({ length: Math.floor((src.length - 1) / ratio) }, (_, i) => {
    const x = i * ratio;
    const k = Math.floor(x);
    return src[k]! + (src[k + 1]! - src[k]!) * (x - k);
  });
}
