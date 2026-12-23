// Progress kept in this browser: daily puzzle solves and streaks, and results against the bots.
// Works without an account; PuzzleSync copies puzzle solves to and from the account when signed in.
import type { Difficulty } from "./ai";
import type { Mode, Move } from "./game";
import { ARCHIVE_START, dateKey } from "./puzzle";

const SOLVED = "uttt-puzzle-solved"; // string[] of days solved without a hint
const HINTED = "uttt-puzzle-hinted"; // string[] of days where a hint was used
const BEST = "uttt-puzzle-best"; // day -> fewest moves
const ARCHIVE = "uttt-puzzle-archive"; // past day -> fewest moves, practice only
const UNSAVED = "uttt-puzzle-unsaved"; // day -> winning moves not yet saved to an account
const BOTS = "uttt-bot-record"; // `${mode}:${level}` -> BotRecord

/** Fired when PuzzleSync adds solves from the player's account to this browser. */
export const PROGRESS_EVENT = "uttt-progress";

function read<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "null") as T | null) ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: play on without saving */
  }
}

export function shiftDay(day: string, days: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return dateKey(d);
}

// ---- Daily puzzle ----

export const solvedDays = () => read<string[]>(SOLVED, []);
export const hintedDays = () => read<string[]>(HINTED, []);
export const archiveBests = () => read<Record<string, number>>(ARCHIVE, {});

/** Fewest moves used on a day, in the daily puzzle or as archive practice. */
export function bestMoves(day: string): number | null {
  const scores = [read<Record<string, number>>(BEST, {})[day], archiveBests()[day]].filter(
    (n): n is number => typeof n === "number",
  );
  return scores.length ? Math.min(...scores) : null;
}

function keepBest(key: string, day: string, moves: number) {
  const all = read<Record<string, number>>(key, {});
  if (typeof all[day] === "number" && all[day] <= moves) return;
  write(key, { ...all, [day]: moves });
}

export const saveArchiveSolve = (day: string, moves: number) => keepBest(ARCHIVE, day, moves);
export const saveDailyBest = (day: string, moves: number) => keepBest(BEST, day, moves);

export function markHinted(day: string) {
  const days = hintedDays();
  if (!days.includes(day)) write(HINTED, [...days, day]);
}

/** Records an unhinted solve of the daily puzzle, and keeps its moves until an account has saved them. */
export function saveDailySolve(day: string, moves: Move[], tries: number) {
  addSolvedDays([day]);
  const unsaved = unsavedSolves();
  if (unsaved[day] && unsaved[day].moves.length <= moves.length) return;
  write(UNSAVED, { ...unsaved, [day]: { moves, tries } });
}

/** Returns true if any of the days were new to this browser. */
export function addSolvedDays(days: string[]): boolean {
  const known = solvedDays();
  const added = days.filter((d) => !known.includes(d));
  if (added.length) write(SOLVED, [...known, ...added].sort());
  return added.length > 0;
}

type Unsaved = Record<string, { moves: Move[]; tries: number }>;

/** Solves waiting for an account. The server only accepts today's and yesterday's, so older ones are dropped. */
export function unsavedSolves(today = dateKey()): Unsaved {
  return Object.fromEntries(
    Object.entries(read<Unsaved>(UNSAVED, {})).filter(([day]) => day >= shiftDay(today, -1)),
  );
}

export function clearUnsaved(day: string) {
  const { [day]: _saved, ...rest } = unsavedSolves();
  write(UNSAVED, rest);
}

/** Days in a row up to today. Yesterday's run still counts until today ends, unless a hint broke it. */
export function streakOn(today: string, solved: string[], hinted: string[] = []): number {
  let day = today;
  if (!solved.includes(day)) {
    if (hinted.includes(day)) return 0;
    day = shiftDay(day, -1);
  }
  let n = 0;
  while (solved.includes(day)) {
    n++;
    day = shiftDay(day, -1);
  }
  return n;
}

export const currentStreak = (today = dateKey()) => streakOn(today, solvedDays(), hintedDays());

/** The newest past puzzle not solved yet, skipping `except` (the one on screen). */
export function nextUnsolvedPast(today: string, except?: string): string | null {
  const done = new Set([...solvedDays(), ...Object.keys(archiveBests())]);
  for (let day = shiftDay(today, -1); day >= ARCHIVE_START; day = shiftDay(day, -1))
    if (day !== except && !done.has(day)) return day;
  return null;
}

// ---- Games against the bots ----

export type BotRecord = { won: number; lost: number; drawn: number; run: number };
export type BotRecords = Partial<Record<`${Mode}:${Difficulty}`, BotRecord>>;

export const botRecords = () => read<BotRecords>(BOTS, {});

/** Adds a finished game and returns all records. `run` counts wins in a row. */
export function recordBotGame(
  mode: Mode,
  level: Difficulty,
  result: "won" | "lost" | "drawn",
): BotRecords {
  const all = botRecords();
  const r = all[`${mode}:${level}`] ?? { won: 0, lost: 0, drawn: 0, run: 0 };
  const next: BotRecords = {
    ...all,
    [`${mode}:${level}`]: { ...r, [result]: r[result] + 1, run: result === "won" ? r.run + 1 : 0 },
  };
  write(BOTS, next);
  return next;
}
