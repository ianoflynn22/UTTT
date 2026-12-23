// The guided first game on the homepage: who gets it, and what it says on each turn.
// Text only. The moves and rules come from game.ts like any other game.
import type { GameState } from "./game";

const GUIDE_KEY = "uttt-guide";

// Anything saved by an earlier game, puzzle or sign-in means this isn't a first visit.
const KNOWN = "^(uttt-guide$|uttt-puzzle-|uttt-bot-|sb-)";

/**
 * Inline <head> script. Marks first-time visitors on <html> before the page paints, so the homepage
 * shows them the guide straight away (the `newcomer:` variant in styles.css) with no jump on load.
 */
export const NEWCOMER_SCRIPT = `try{if(!Object.keys(localStorage).some(function(k){return /${KNOWN}/.test(k)}))document.documentElement.dataset.newcomer=""}catch(e){}`;

export function isNewcomer(): boolean {
  try {
    return !Object.keys(localStorage).some((k) => new RegExp(KNOWN).test(k));
  } catch {
    return false; // storage blocked: the guide would come back on every visit
  }
}

export function saveGuideSeen() {
  delete document.documentElement.dataset["newcomer"];
  try {
    localStorage.setItem(GUIDE_KEY, "1");
  } catch {
    /* storage blocked */
  }
}

const PLACES = [
  "top-left",
  "top-middle",
  "top-right",
  "middle-left",
  "centre",
  "middle-right",
  "bottom-left",
  "bottom-middle",
  "bottom-right",
];

/** "the centre board" on a 3×3 grid; bigger grids have no everyday names, so "board 5". */
export const boardName = (b: number, size: number) =>
  size === 3 ? `the ${PLACES[b]} board` : `board ${b + 1}`;

/** Turns the player (X) has taken. */
export const turnsTaken = (s: GameState) => s.boards.flat().filter((c) => c === "X").length;

/** The rules are all explained by this many of the player's turns. */
export const LESSON_TURNS = 3;

/** How long the bot waits, so there is time to read why it goes where it goes. */
export function guideDelay(s: GameState): number {
  const n = turnsTaken(s);
  return n <= 1 ? 2400 : n <= LESSON_TURNS ? 1600 : 800;
}

/** What the guide says about an Ultimate game where the player is X and the bot is O. */
export function guideText(s: GameState): { title: string; body: string } {
  if (s.over) {
    if (s.winner === "X")
      return { title: "You win!", body: "That's three small boards in a row." };
    if (s.winner === "O") return { title: "O wins", body: "O got three small boards in a row." };
    return {
      title: "It's a draw",
      body: "Every small board is finished and nobody has three in a row.",
    };
  }
  const last = s.lastMove;
  if (!last)
    return {
      title: "You're X. Tap any square",
      body: "Nine small boards make one big game. You'll learn the rules as you play.",
    };

  const square = PLACES[last.c];
  const played = boardName(last.b, s.size);
  // No moves are allowed on a finished board, so this one was finished by the last move.
  const finished = s.completed[last.b] ?? null;
  const free = s.target === null;
  const next = boardName(last.c, s.size);

  if (s.current === "O") {
    const title = free ? "O can play on any board" : `O must play in ${next}`;
    if (finished === "X")
      return { title, body: `You won ${played}! Win three in a row to win the game.` };
    if (free) return { title, body: "You sent O to a finished board, so O gets a free choice." };
    return { title, body: `That's because you tapped the ${square} square.` };
  }

  const title = free ? "Play on any open board" : `Now play in ${next}`;
  if (finished === "O") return { title, body: `O won ${played} with that move.` };
  if (finished === "D")
    return { title, body: `Nobody won ${played}, so it counts for neither of you.` };
  if (free) return { title, body: "O sent you to a finished board, so you get a free choice." };
  switch (turnsTaken(s)) {
    case 1:
      return { title, body: `O tapped the ${square} square, so that's where you go.` };
    case 2:
      return { title, body: "Get three in a row on a small board to win it." };
    case LESSON_TURNS:
      return { title, body: "Win three small boards in a row to win the game." };
    default:
      return { title, body: "Before you tap, check which board you're sending O to." };
  }
}
