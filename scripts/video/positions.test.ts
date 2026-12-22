import { describe, expect, it } from "bun:test";
import { applyMove, legalMoves, type GameState, type Move } from "../../src/lib/game";
import { findGame, findPuzzle, same } from "./positions";
import { videoFor, VIDEOS } from "./schedule";

// A second, deliberately plain solver, so the search code isn't marking its own homework.
function winsWithin(s: GameState, n: number): boolean {
  return n > 0 && legalMoves(s).some((m) => moveWins(s, m, n));
}
function moveWins(s: GameState, m: Move, n: number): boolean {
  const a = applyMove(s, m);
  if (a.over) return a.winner === s.current;
  return (
    n > 1 &&
    legalMoves(a).every((r) => {
      const b = applyMove(a, r);
      return !b.over && winsWithin(b, n - 1);
    })
  );
}
const days = Array.from({ length: 12 }, (_, i) => `2027-01-${String(i + 1).padStart(2, "0")}`);

describe("puzzle videos", () => {
  for (const n of [1, 2, 3] as const) {
    it(`win in ${n}: exactly one first move works, and the line shown wins`, () => {
      for (const d of n === 3 ? days.slice(0, 4) : days) {
        const p = findPuzzle(n, d);
        expect(p.start.current).toBe("X");
        expect(winsWithin(p.start, n - 1)).toBe(false);
        const works = legalMoves(p.start).filter((m) => moveWins(p.start, m, n));
        expect(works).toEqual([p.answer]);
        const end = p.line.reduce((s, m) => applyMove(s, m), p.start);
        expect(p.line.length).toBe(n * 2 - 1);
        expect(end.winner).toBe("X");
      }
    });
  }

  it("trap: every move but the answer loses at once, including the bait", () => {
    for (const d of days) {
      const p = findPuzzle("trap", d);
      const losing = legalMoves(p.start).filter((m) => winsWithin(applyMove(p.start, m), 1));
      expect(losing.length).toBe(p.choices - 1);
      expect(losing.some((m) => same(m, p.answer))).toBe(false);
      const taken = applyMove(p.start, p.bait!);
      expect(taken.completed[p.bait!.b]).toBe("X");
      expect(applyMove(taken, p.punish!).winner).toBe("O");
    }
  });

  it("gives the same video for the same day, and a full game has a winner", () => {
    expect(findPuzzle(2, "2027-01-06")).toEqual(findPuzzle(2, "2027-01-06"));
    expect(findGame("2027-01-02").states.at(-1)!.winner).not.toBeNull();
  });
});

describe("schedule", () => {
  it("runs the tutorials after the launch batch on Sundays, then puzzles", () => {
    expect(videoFor("2026-12-28")).toBe("win-1");
    expect(videoFor("2026-12-27")).toBe("how-to-win");
    expect(videoFor("2027-01-24")).toBe("give-one-up");
    expect(videoFor("2027-01-31")).toBe("win-2");
    for (const d of days) expect(VIDEOS).toContain(videoFor(d));
  });
});
