import type { GameState, Mode } from "@/lib/game";
import type { Opponent } from "./progress";

export const MODE_LABEL: Record<Mode, string> = {
  ultimate: "Ultimate",
  tttplus: "Plus",
  ultimateplus: "Ultimate Plus",
  ttt: "Classic",
};

export const OPPONENT_LABEL: Record<Opponent, string> = {
  easy: "Easy bot",
  medium: "Medium bot",
  hard: "Hard bot",
  friend: "2 players",
};

const GOAL: Record<Mode, string> = {
  ultimate: "Win three small boards in a row.",
  tttplus: "Get four in a row. A + counts for both players.",
  ultimateplus: "Win four small boards in a row. A + counts for both players.",
  ttt: "Get three in a row.",
};

const NAMES = [
  "top-left",
  "top-middle",
  "top-right",
  "middle-left",
  "center",
  "middle-right",
  "bottom-left",
  "bottom-middle",
  "bottom-right",
];

/** Where a square or board sits: "top-left", or "row 1, column 1" on 4×4 grids. */
export const placeName = (i: number, size: number) =>
  size === 3 ? NAMES[i]! : `row ${Math.floor(i / size) + 1}, column ${(i % size) + 1}`;

const boardName = (i: number, size: number) =>
  size === 3 ? `the ${NAMES[i]} board` : `the board at ${placeName(i, size)}`;

const sentTo = (s: GameState) =>
  s.target !== null && s.completed[s.target] === null ? s.target : null;

export function headline(s: GameState, opponent: Opponent): string {
  if (s.over) {
    if (!s.winner) return "It's a draw";
    if (opponent === "friend") return `${s.winner} wins!`;
    return s.winner === "X" ? "You win!" : "The bot wins";
  }
  if (opponent === "friend") return `${s.current}'s turn`;
  return s.current === "X" ? "Your turn" : "Bot is thinking…";
}

export function hint(s: GameState): string {
  if (s.over || !s.ultimate || !s.lastMove) return GOAL[s.mode];
  const t = sentTo(s);
  return t === null ? "Free move: any open board." : `Play in ${boardName(t, s.size)}.`;
}

/** Tips for a player's first game: they explain the move that just happened. */
export function coachTip(s: GameState): string {
  return s.ultimate ? boardsTip(s) : plusTip(s);
}

function plusTip(s: GameState): string {
  const last = s.lastMove;
  if (!last)
    return "Get four in a row to beat the bot. Watch out: any move can turn into a wild +.";
  const me = s.current === "X";
  if (s.boards[last.b]![last.c] === "+")
    return me
      ? "The bot's move turned into a +. It counts for both of you, so use it in your line!"
      : "Your move turned into a +! It counts for both of you, so the bot can use it too.";
  return me ? "Four in a row wins. Every + counts as yours too." : "Now the bot picks a square.";
}

function boardsTip(s: GameState): string {
  const last = s.lastMove;
  if (!last) return "Pick any square. Your choice also decides where the bot plays next.";
  const me = s.current === "X";
  const t = sentTo(s);
  if (s.completed[last.b] === "X" && !me)
    return s.meta[last.b] === "+"
      ? "You won a small board, and it turned into a +! It counts for both of you."
      : `You won a small board! Win ${s.size === 3 ? "three" : "four"} in a row to win the game.`;
  if (t === null)
    return me
      ? "That board is finished, so you get a free move. Play anywhere."
      : "That board is finished, so the bot can play anywhere.";
  const square = placeName(last.c, s.size);
  const spot = s.size === 3 ? `a ${square} square` : square;
  return me
    ? `The bot chose ${spot}, so you must play in ${boardName(t, s.size)}.`
    : `You chose ${spot}, so the bot must play in ${boardName(t, s.size)}.`;
}
