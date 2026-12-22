// A Reel is one video being recorded: call its methods in order and it writes the frames.
import { path as FFMPEG } from "@ffmpeg-installer/ffmpeg";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  applyMove,
  cloneState,
  type GameState,
  type Mark,
  type Move,
  type Player,
} from "../../src/lib/game";
import { C, draw, FPS, H, W, type View } from "./draw";
import { mixdown, RATE, SFX, type Cue, type Sfx } from "./sound";
import type { Step } from "./story";
import { speak } from "./voice";

const run = async (cmd: string, args: string[]) => {
  const p = spawn(cmd, args, { stdio: ["ignore", "inherit", "inherit"] });
  const [code] = await once(p, "close");
  if (code !== 0) throw new Error(`${cmd} failed (${code})`);
};

/** Measured loudness of a sound file, in LUFS. */
async function loudness(file: string): Promise<number> {
  const p = spawn(FFMPEG, ["-hide_banner", "-i", file, "-af", "ebur128", "-f", "null", "-"], {
    stdio: ["ignore", "ignore", "pipe"],
  });
  let log = "";
  p.stderr.on("data", (d) => (log += d));
  await once(p, "close");
  const found = [...log.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1);
  if (!found) throw new Error("Could not measure the loudness");
  return Number(found[1]);
}

export class Reel {
  private frames = 0;
  private cues: Cue[] = [];
  private voiceEnd = 0;
  private dir = mkdtempSync(join(tmpdir(), "uttt-video-"));
  private ff;
  readonly v: View;

  constructor(
    state: GameState,
    private opts: { voice: boolean },
  ) {
    this.v = {
      state,
      title: "",
      sub: "",
      titleIn: 1,
      pop: null,
      claim: null,
      send: null,
      beam: 0,
      showActive: true,
      boards: [],
      cells: [],
      timer: null,
      footer: "",
      shake: 0,
      zoom: 1,
      dim: 0,
      clock: 0,
    };
    this.ff = spawn(
      FFMPEG,
      [
        "-y",
        "-loglevel",
        "error",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgba",
        "-s",
        `${W}x${H}`,
        "-r",
        `${FPS}`,
        "-i",
        "-",
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "19",
        "-pix_fmt",
        "yuv420p",
        join(this.dir, "silent.mp4"),
      ],
      { stdio: ["pipe", "inherit", "inherit"] },
    );
  }

  get time() {
    return this.frames / FPS;
  }
  get state() {
    return this.v.state;
  }

  sfx(name: Sfx, gain = 1) {
    this.cues.push({ at: this.time, pcm: SFX[name], gain });
  }

  private async frame() {
    this.v.clock = this.time;
    const buf = Buffer.from(draw(this.v));
    if (!this.ff.stdin.write(buf)) await once(this.ff.stdin, "drain");
    this.frames++;
  }

  /** Run an animation: `step` receives 0 to 1 across the given time. */
  async animate(secs: number, step: (p: number) => void) {
    const n = Math.max(1, Math.round(secs * FPS));
    for (let i = 1; i <= n; i++) {
      step(i / n);
      await this.frame();
    }
  }

  async wait(secs: number) {
    if (secs > 0) await this.animate(secs, () => {});
  }

  /** Change the headline. The new one slides in over whatever happens next. */
  async title(title: string, sub = "") {
    this.v.title = title;
    this.v.sub = sub;
    await this.animate(0.2, (p) => (this.v.titleIn = p));
  }

  /** Start a spoken line. Later calls run alongside it; `heard()` waits for it to end. */
  async say(text: string) {
    await this.heard();
    let secs = text.split(/\s+/).length / 2.7; // reading time when there is no voice
    if (this.opts.voice) {
      const pcm = await speak(text);
      secs = pcm.length / RATE;
      this.cues.push({ at: this.time, pcm, gain: 1.15 });
    }
    this.voiceEnd = this.time + secs;
  }

  async heard(pause = 0.2) {
    if (this.voiceEnd > 0) await this.wait(this.voiceEnd + pause - this.time);
    this.voiceEnd = 0;
  }

  /** Fast-forward through part of a prepared game. */
  async skim(steps: Step[], speed: number) {
    for (const s of steps) await this.play(s.move, { rng: s.rng, speed, volume: 0.45 });
  }

  /** Play a legal move with its full animation. `speed` shrinks every step. */
  async play(
    m: Move,
    o: { speed?: number; volume?: number; send?: boolean; rng?: number[]; shake?: boolean } = {},
  ) {
    const k = 1 / (o.speed ?? 1);
    const volume = o.volume ?? 1;
    const prev = this.v.state;
    const queue = [...(o.rng ?? [])];
    const next = applyMove(prev, m, () => queue.shift() ?? 1);
    if (next === prev) throw new Error(`Illegal move ${m.b},${m.c}`);
    const placed = next.boards[m.b]![m.c]!;
    const claimed = next.ultimate && next.completed[m.b] !== null && next.completed[m.b] !== "D";

    // Show the mark first, with the board still as it was.
    const during = cloneState(prev);
    during.boards[m.b]![m.c] = placed;
    during.lastMove = m;
    this.v.state = during;
    this.v.cells = [];
    this.sfx(placed, volume);
    await this.animate(0.24 * k, (p) => (this.v.pop = { move: m, p }));
    this.v.pop = null;

    if (claimed) {
      this.v.state = { ...next, target: null, over: true, winner: null };
      this.sfx(next.completed[m.b] === "X" ? "claim" : "claimO", volume);
      await this.animate(0.5 * k, (p) => (this.v.claim = { b: m.b, p }));
      this.v.claim = null;
    }
    if (!next.over && next.ultimate && o.send !== false) {
      this.v.state = { ...next, over: true };
      this.sfx("send", 0.8 * volume);
      await this.animate(
        0.4 * k,
        (p) => (this.v.send = { from: m, to: next.target, p, mark: placed }),
      );
      this.v.send = null;
    }
    this.v.state = next;
    if (next.winner) {
      this.sfx(next.winner === "O" && o.shake ? "lose" : "win");
      await this.animate(0.45, (p) => {
        this.v.beam = p;
        this.v.zoom = 1 + 0.035 * Math.sin(Math.PI * p);
        if (o.shake) this.v.shake = 1 - p;
      });
      this.v.shake = 0;
      this.v.zoom = 1;
    }
  }

  /** Stop the build if a script's "X wins" line isn't what the engine says happened. */
  expectWinner(p: Player) {
    if (this.v.state.winner !== p)
      throw new Error(`Script says ${p} wins, but the engine says ${this.v.state.winner}`);
  }

  /** Jump back to an earlier position. */
  async rewind(state: GameState) {
    this.sfx("rewind");
    await this.animate(0.2, (p) => (this.v.dim = p * 0.85));
    this.v.state = state;
    this.v.beam = 0;
    this.v.boards = [];
    this.v.cells = [];
    await this.animate(0.25, (p) => (this.v.dim = (1 - p) * 0.85));
  }

  /** Swap in a hand-arranged position (tutorial set-ups only). */
  set(state: GameState) {
    this.v.state = state;
    this.v.beam = 0;
    this.v.boards = [];
    this.v.cells = [];
  }

  /** Thinking time: a bar runs down with a tick each second. */
  async countdown(secs: number) {
    for (let i = 0; i < secs; i++) {
      this.sfx("tick", i >= secs - 3 ? 1.6 : 1);
      await this.animate(1, (p) => (this.v.timer = 1 - (i + p) / secs));
    }
    this.v.timer = null;
  }

  mark(cells: Move[], color: string = C.plus) {
    this.v.cells = cells.map((m) => ({ m, color }));
  }
  outline(boards: number[], color: string = C.plus) {
    this.v.boards = boards.map((b) => ({ b, color }));
  }

  async save(out: string) {
    await this.heard();
    this.ff.stdin.end();
    const [code] = this.ff.exitCode === null ? await once(this.ff, "close") : [this.ff.exitCode];
    if (code !== 0) throw new Error("ffmpeg failed while encoding");
    const wav = join(this.dir, "sound.wav");
    writeFileSync(wav, mixdown(this.cues, this.time));
    // One fixed volume change to about -14 LUFS, the level TikTok plays at. Riding the volume up
    // and down instead would lift the hiss between words.
    const gain = Math.min(20, -14 - (await loudness(wav)));
    await run(FFMPEG, [
      "-y",
      "-loglevel",
      "error",
      "-i",
      join(this.dir, "silent.mp4"),
      "-i",
      wav,
      "-c:v",
      "copy",
      "-af",
      `volume=${gain.toFixed(1)}dB,alimiter=limit=0.84:level=false`,
      "-ar",
      "48000",
      "-ac",
      "2",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-movflags",
      "+faststart",
      out,
    ]);
    rmSync(this.dir, { recursive: true, force: true });
    return this.time;
  }
}

// Helpers for arranging tutorial positions by hand. Moves are still played by the real engine.
export function put(s: GameState, b: number, cells: Record<number, Mark>): GameState {
  const t = cloneState(s);
  for (const [c, m] of Object.entries(cells)) t.boards[b]![Number(c)] = m;
  return t;
}
export function claimed(s: GameState, b: number, p: Player, line: number[]): GameState {
  const t = cloneState(s);
  for (const c of line) t.boards[b]![c] = p;
  t.completed[b] = p;
  t.meta[b] = p;
  return t;
}
export function turn(s: GameState, p: Player, target: number | null): GameState {
  return { ...cloneState(s), current: p, target };
}
