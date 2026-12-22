import type { Difficulty } from "@/lib/ai";
import type { Mode } from "@/lib/game";

export type Opponent = "friend" | Difficulty;

/** Easiest to explain first; this is also the order "Next challenge" walks through. */
export const MODES: Mode[] = ["ultimate", "tttplus", "ultimateplus", "ttt"];
export const LEVELS: Difficulty[] = ["easy", "medium", "hard"];
export const MAX_STARS = MODES.length * LEVELS.length;

export interface Progress {
  /** Best level beaten in each mode: 0 none, 1 easy, 2 medium, 3 hard. */
  stars: Record<Mode, number>;
  /** The first-game tips have been finished or skipped. */
  coached: boolean;
  muted: boolean;
}

export const EMPTY: Progress = {
  stars: { ttt: 0, tttplus: 0, ultimate: 0, ultimateplus: 0 },
  coached: false,
  muted: false,
};

export const totalStars = (p: Progress) => MODES.reduce((n, m) => n + p.stars[m], 0);

export function parseProgress(raw: string | null | undefined): Progress {
  let o: { stars?: Record<string, unknown>; coached?: unknown; muted?: unknown } = {};
  try {
    o = JSON.parse(raw ?? "{}") ?? {};
  } catch {
    /* start again from nothing */
  }
  const stars = { ...EMPTY.stars };
  for (const m of MODES) {
    const v = o.stars?.[m];
    if (typeof v === "number" && v > 0) stars[m] = Math.min(LEVELS.length, Math.floor(v));
  }
  return { stars, coached: o.coached === true, muted: o.muted === true };
}

/** Joins this device's progress with the player's CrazyGames save. Stars are never lost. */
export function mergeProgress(device: Progress, account: Progress): Progress {
  const stars = { ...device.stars };
  for (const m of MODES) stars[m] = Math.max(stars[m], account.stars[m]);
  return { stars, coached: device.coached || account.coached, muted: device.muted };
}

export function recordWin(p: Progress, mode: Mode, level: Difficulty): Progress {
  const earned = LEVELS.indexOf(level) + 1;
  if (earned <= p.stars[mode]) return p;
  return { ...p, stars: { ...p.stars, [mode]: earned } };
}

/** What to offer after a win: a harder bot in this mode, then the next mode with stars left. */
export function nextChallenge(p: Progress, mode: Mode): { mode: Mode; level: Difficulty } | null {
  const from = MODES.indexOf(mode);
  for (let i = 0; i < MODES.length; i++) {
    const m = MODES[(from + i) % MODES.length]!;
    const level = LEVELS[p.stars[m]];
    if (level) return { mode: m, level };
  }
  return null;
}
