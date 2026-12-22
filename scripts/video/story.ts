// Full games for the how-to-play tutorials. Each one carries on from the opening moves shown on
// screen, so the video can fast-forward through a single real game instead of cutting to a new board.
import { applyMove, legalMoves, winningLines, type GameState, type Move } from "../../src/lib/game";
import { seededRng } from "../../src/lib/puzzle";

export interface Step {
  move: Move;
  /** The random draws this move used, so it replays with the same pluses. */
  rng: number[];
}

/** How much a move builds towards winning its small board. */
function progress(s: GameState, m: Move): number {
  let score = 0;
  for (const line of winningLines(s.size)) {
    if (!line.includes(m.c)) continue;
    const cells = line.map((c) => s.boards[m.b]![c]);
    if (cells.every((v) => v === null || v === "+" || v === s.current)) {
      score += cells.filter((v) => v !== null).length ** 2 + 0.5;
    }
  }
  return score;
}

function pick(s: GameState, rng: () => number): Move {
  let best = legalMoves(s)[0]!;
  let bestScore = -Infinity;
  for (const m of legalMoves(s)) {
    const n = applyMove(s, m, () => 1);
    // X plays with a plan and O less so, which keeps the game short enough to show.
    let score = progress(s, m) * (s.current === "X" ? 1 : 0.5) + rng() * 4;
    if (n.winner === s.current) score += 1000;
    else if (n.completed[m.b] === s.current) score += 30;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

/** Play on from `start` to the end of the game. The same seed always gives the same game. */
export function playOn(start: GameState, seed: number): { steps: Step[]; states: GameState[] } {
  const rng = seededRng(seed);
  const states = [start];
  const steps: Step[] = [];
  let s = start;
  while (!s.over) {
    const move = pick(s, rng);
    const used: number[] = [];
    s = applyMove(s, move, () => {
      const v = rng();
      used.push(v);
      return v;
    });
    steps.push({ move, rng: used });
    states.push(s);
  }
  return { steps, states };
}
