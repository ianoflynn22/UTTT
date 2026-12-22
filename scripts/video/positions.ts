// Finds the positions the daily videos are built on. Everything is seeded by date, so the same
// day always gives the same video, and every claim made on screen ("one move wins", "8 of 9 lose")
// is proved here by exhaustive search over the real rules in src/lib/game.ts.
import {
  applyMove,
  cloneState,
  findWin,
  legalMoves,
  newGame,
  type GameState,
  type Mark,
  type Move,
  type Player,
} from "../../src/lib/game";
import { seededRng, winningMoves } from "../../src/lib/puzzle";

export const other = (p: Player): Player => (p === "X" ? "O" : "X");
export const same = (a: Move, b: Move) => a.b === b.b && a.c === b.c;
const count = (s: GameState, p: Player) => s.completed.filter((w) => w === p).length;
const captures = (s: GameState, m: Move) => applyMove(s, m).completed[m.b] === s.current;

/** First winning move, without building the full list. */
export function canWinNow(s: GameState): Move | null {
  if (s.over) return null;
  for (const m of legalMoves(s)) {
    // Winning the game means winning a small board that finishes a big line, so skip the rest.
    const n = applyMove(s, m);
    if (n.over && n.winner === s.current) return m;
  }
  return null;
}

/** Can the side to move force a win within `n` of its own moves, whatever the opponent does? */
export function forcesWin(s: GameState, n: number): boolean {
  if (s.over) return false;
  if (canWinNow(s)) return true;
  return n > 1 && legalMoves(s).some((m) => keepsForcedWin(s, m, n));
}

/** Does playing `m` force a win within `n` moves, counting `m` itself? */
export function keepsForcedWin(s: GameState, m: Move, n: number): boolean {
  const after = applyMove(s, m);
  if (after.over) return after.winner === s.current;
  if (n <= 1 || canWinNow(after)) return false;
  return legalMoves(after).every((r) => forcesWin(applyMove(after, r), n - 1));
}

/** Moves that do not hand the opponent an immediate win. */
export function safeMoves(s: GameState): Move[] {
  return legalMoves(s).filter((m) => {
    const n = applyMove(s, m);
    return n.over || !canWinNow(n);
  });
}

/** A plausible human-ish move: wins, takes boards, avoids gifts, otherwise varied. */
function sensibleMove(s: GameState, rng: () => number, care: number): Move {
  let best = legalMoves(s)[0]!;
  let bestScore = -Infinity;
  const me = s.current;
  for (const m of legalMoves(s)) {
    const n = applyMove(s, m);
    let score = rng() * 6;
    if (n.over && n.winner === me) score += 1000;
    if (n.completed[m.b] === me) score += 8;
    if (!n.over && rng() < care) {
      if (n.target === null) score -= 5;
      for (const r of legalMoves(n)) {
        const k = applyMove(n, r);
        if (k.over && k.winner === n.current) {
          score -= 200;
          break;
        }
        if (k.completed[r.b] === n.current) score -= 3;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

export interface Game {
  states: GameState[];
  moves: Move[];
}

export function playGame(seed: number, care = 0.8): Game {
  const rng = seededRng(seed);
  let s = newGame("ultimate");
  const states = [s];
  const moves: Move[] = [];
  while (!s.over) {
    const m = sensibleMove(s, rng, care);
    s = applyMove(s, m);
    moves.push(m);
    states.push(s);
  }
  return { states, moves };
}

const flip = (v: Mark): Mark => (v === "X" ? "O" : v === "O" ? "X" : v);

/** Swap colours so the viewer is always X. */
export function asX(s: GameState): GameState {
  if (s.current === "X") return s;
  const t = cloneState(s);
  t.boards = s.boards.map((b) => b.map(flip));
  t.completed = s.completed.map((v) => (v === "D" ? "D" : (flip(v) as Player | null)));
  t.meta = s.meta.map(flip);
  t.current = "X";
  t.winner = flip(s.winner) as Player | null;
  return t;
}

export interface Puzzle {
  kind: "win" | "trap";
  start: GameState;
  /** Number of attacker moves in the forced win (kind "win"). */
  n: number;
  /** The one correct first move. */
  answer: Move;
  /** Full line to show, viewer and opponent alternating. */
  line: Move[];
  /** Number of legal moves at the start. */
  choices: number;
  /** How many replies the opponent has after the answer. */
  replies: number;
  /** kind "trap": the tempting capture, and the reply that punishes it. */
  bait?: Move;
  punish?: Move;
}

/** The opponent's most natural defence: win a board if possible, else the first that survives longest. */
function stubbornReply(s: GameState, n: number): Move {
  const legal = legalMoves(s);
  const lasting = legal.filter((r) => !forcesWin(applyMove(s, r), n - 1));
  const pool = lasting.length ? lasting : legal;
  return pool.find((r) => captures(s, r)) ?? pool[0]!;
}

function solve(start: GameState, first: Move, n: number): Move[] {
  const line = [first];
  let s = applyMove(start, first);
  for (let left = n - 1; !s.over; left--) {
    const r = stubbornReply(s, left);
    line.push(r);
    s = applyMove(s, r);
    const now = canWinNow(s);
    const m = now ?? legalMoves(s).find((x) => keepsForcedWin(s, x, left))!;
    line.push(m);
    s = applyMove(s, m);
  }
  return line;
}

function asWin(s: GameState, n: number): Puzzle | null {
  const legal = legalMoves(s);
  if (n === 1) {
    const wins = winningMoves(s);
    // A free move with several boards on offer, where only one capture wins the game.
    if (wins.length !== 1 || s.target !== null || legal.length < 14) return null;
    if (legal.filter((m) => captures(s, m)).length < 3) return null;
    return {
      kind: "win",
      start: s,
      n,
      answer: wins[0]!,
      line: [wins[0]!],
      choices: legal.length,
      replies: 0,
    };
  }
  if (legal.length < 4 || legal.length > (n === 2 ? 40 : 9)) return null;
  if (forcesWin(s, n - 1)) return null;
  let answer: Move | null = null;
  for (const m of legal) {
    if (!keepsForcedWin(s, m, n)) continue;
    if (answer) return null; // must be the only solution
    answer = m;
  }
  if (!answer) return null;
  const replies = legalMoves(applyMove(s, answer)).length;
  if (replies < 2) return null;
  const line = solve(s, answer, n);
  if (line.length !== n * 2 - 1) return null;
  return { kind: "win", start: s, n, answer, line, choices: legal.length, replies };
}

function asTrap(s: GameState): Puzzle | null {
  const legal = legalMoves(s);
  if (legal.length < 5 || winningMoves(s).length) return null;
  const safe = safeMoves(s);
  if (safe.length !== 1) return null;
  const answer = safe[0]!;
  const bait = legal.find((m) => !same(m, answer) && captures(s, m));
  if (!bait || captures(s, answer)) return null;
  return {
    kind: "trap",
    start: s,
    n: 0,
    answer,
    line: [answer],
    choices: legal.length,
    replies: legalMoves(applyMove(s, answer)).length,
    bait,
    punish: canWinNow(applyMove(s, bait))!,
  };
}

export function hash(text: string): number {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}

/** Search seeded games until one contains the kind of position asked for. */
export function findPuzzle(want: 1 | 2 | 3 | "trap", key: string): Puzzle {
  const base = hash(`${want}:${key}`);
  for (let i = 0; i < 20000; i++) {
    const { states } = playGame(base + i * 7919, 0.55);
    for (let k = 16; k < states.length - 1; k++) {
      const s = states[k]!;
      // Both sides need two boards or the big board has nothing to read.
      if (count(s, s.current) < 2) continue;
      const t = asX(s);
      const p = want === "trap" ? asTrap(t) : asWin(t, want);
      if (p) return p;
    }
  }
  throw new Error(`No ${want} puzzle found for ${key}`);
}

/** A full game with some back and forth that ends in a win. */
export function findGame(key: string): Game {
  const base = hash(`game:${key}`);
  let best: Game | null = null;
  let bestScore = -Infinity;
  for (let i = 0; i < 150; i++) {
    const g = playGame(base + i * 7919, 0.85);
    const end = g.states.at(-1)!;
    if (!end.winner || g.moves.length < 34 || g.moves.length > 52) continue;
    let changes = 0;
    let lead = 0;
    for (const s of g.states) {
      const d = Math.sign(count(s, "X") - count(s, "O"));
      if (d && d !== lead) {
        changes++;
        lead = d;
      }
    }
    const score = changes * 3 + count(end, other(end.winner)) - Math.abs(g.moves.length - 42) / 6;
    if (score > bestScore) {
      bestScore = score;
      best = g;
    }
  }
  if (!best) throw new Error(`No game found for ${key}`);
  return best;
}

/** Winning line of each finished small board, and of the big board, for drawing. */
export function winLines(s: GameState): { boards: (number[] | null)[]; meta: number[] | null } {
  const boards = s.boards.map((cells) => findWin(cells, s.size)?.line ?? null);
  return { boards, meta: s.ultimate && s.winner ? (findWin(s.meta, s.size)?.line ?? null) : null };
}
