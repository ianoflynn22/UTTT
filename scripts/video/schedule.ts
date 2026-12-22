// Which video goes out on which day. Weeks start on Monday; the first week began 2026-12-21.
import { TUTORIALS } from "./tutorials";

export const VIDEOS = ["win-1", "win-2", "win-3", "trap", "game", ...TUTORIALS.map((t) => t.id)];

const WEEK = ["win-1", "trap", "win-2", "trap", "win-3", "game"];
/** Posted together when the account launched, so Sundays carry on from the next tutorial. */
const LAUNCH_TUTORIALS = 3;
const START = Date.UTC(2026, 11, 21);
/** The launch batch covers every day before this one. */
export const DAILY_FROM = "2026-12-24";
const DAY = 86_400_000;

export function videoFor(date: string): string {
  const day = Math.round((Date.parse(`${date}T00:00:00Z`) - START) / DAY);
  if (!Number.isFinite(day)) throw new Error(`Bad date "${date}"`);
  const weekday = ((day % 7) + 7) % 7;
  if (weekday < 6) return WEEK[weekday]!;
  // Sundays work through the tutorials once, then go back to puzzles.
  const week = Math.floor(day / 7);
  return (week >= 0 && TUTORIALS[week + LAUNCH_TUTORIALS]?.id) || "win-2";
}
