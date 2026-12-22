// The daily videos. Each function records one Reel and returns the words to post with it.
import { newGame, type GameState } from "../../src/lib/game";
import { C } from "./draw";
import { findGame, findPuzzle, winLines } from "./positions";
import { Reel } from "./reel";

export interface Post {
  title: string;
  caption: string;
}

export const TAGS = "#tictactoe #ultimatetictactoe #puzzle #boardgames #brainteaser";

function lineName(line: number[]): string {
  const [a, b] = [line[0]!, line[1]!];
  if (b - a === 1) return ["Top row", "Middle row", "Bottom row"][Math.floor(a / 3)]!;
  if (b - a === 3) return ["Left column", "Middle column", "Right column"][a]!;
  return "Corner to corner";
}

const NUMBERS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
/** Small numbers as words, so the voice reads them naturally. */
const word = (n: number) => NUMBERS[n] ?? String(n);

const whereToPlay = (s: GameState) =>
  s.target === null ? "You're X. Make 3 boards in a row." : "You're X. Start in the gold board.";

export async function endCard(r: Reel, title: string, sub: string) {
  r.sfx("send", 0.5);
  r.v.footer = "utttplus.com";
  await r.title(title, sub);
  await r.wait(2.4);
}

export async function winVideo(
  n: 1 | 2 | 3,
  key: string,
  out: string,
  voice: boolean,
): Promise<Post> {
  const p = findPuzzle(n, key);
  const r = new Reel(p.start, { voice });
  r.v.title = n === 1 ? "One move [x:wins] this." : `[x:Win] in ${n} moves.`;
  r.v.sub = whereToPlay(p.start);
  await r.say(
    n === 1
      ? "You're playing X. One move wins this whole game. Can you see it?"
      : `You're playing X, and you can force a win in ${word(n)} moves. Find the first one.`,
  );
  await r.wait(0.5);
  await r.countdown(n === 1 ? 6 : n === 2 ? 8 : 10);

  for (let i = 0; i < p.line.length; i++) {
    const last = i === p.line.length - 1;
    const mine = i % 2 === 0;
    if (n > 1) {
      if (i === 0)
        await r.title("[x:X] plays here.", `O gets ${p.replies} possible replies. They all lose.`);
      else if (last) await r.title("[x:X] wins anyway.");
      else if (mine) await r.title("[x:X] keeps going.", "O still has no way out.");
      else await r.title("[o:O] tries this.");
    } else await r.title("[x:Right here.]");
    if (n === 1) await r.say("It's right here.");
    else if (i === 0) await r.say("X plays here, and now every reply loses.");
    else if (last) await r.say("X wins anyway.");
    else if (i === 1) await r.say("O tries this.");
    r.mark([p.line[i]!], mine ? C.X : C.O);
    await r.wait(last ? 0.7 : 0.6);
    await r.play(p.line[i]!);
    await r.wait(i === 0 && n > 1 ? 1.6 : 0.6);
  }
  await r.title(`${lineName(winLines(r.state).meta!)}. [x:X wins.]`, "Did you see it in time?");
  if (n === 1) await r.say("Three boards in a row. Did you get it in time?");
  await r.wait(1.7);
  await r.heard();
  await r.say("Try today's daily puzzle at utttplus.com.");
  await endCard(r, "Try today's [g:daily puzzle].", "Free, in your browser");
  await r.save(out);
  return {
    title: n === 1 ? "One move wins this" : `Win in ${n} moves`,
    caption:
      (n === 1
        ? "One move wins the whole game. Did you find it before the timer ran out?"
        : `X can force a win in ${n} moves, whatever O does. How long did it take you?`) +
      ` New puzzle every day at utttplus.com ${TAGS}`,
  };
}

export async function trapVideo(key: string, out: string, voice: boolean): Promise<Post> {
  const p = findPuzzle("trap", key);
  const r = new Reel(p.start, { voice });
  r.v.title = `${p.choices} moves. [g:${p.choices - 1} lose.]`;
  r.v.sub = "You're X. Find the one that doesn't.";
  await r.say(
    `You're playing X. You have ${word(p.choices)} moves, and ${word(p.choices - 1)} of them lose. Find the safe one.`,
  );
  await r.wait(0.5);
  await r.countdown(7);

  await r.title("Taking this board looks good.");
  await r.say("Taking this board looks good.");
  r.mark([p.bait!], C.X);
  await r.wait(0.8);
  await r.play(p.bait!);
  const free = r.state.target === null;
  await r.title(free ? "But now [o:O] can play anywhere." : "But it sends [o:O] here.");
  await r.say(
    free ? "But now O can play anywhere, and O wins." : "But it sends O here, and O wins.",
  );
  await r.wait(1);
  r.mark([p.punish!], C.O);
  await r.wait(0.5);
  await r.play(p.punish!, { shake: true });
  await r.title("[o:O wins.]", "One greedy move.");
  await r.wait(1.3);
  await r.heard();

  await r.rewind(p.start);
  await r.title("Play [x:this] instead.");
  await r.say("This is the only safe move. It keeps X in the game.");
  r.mark([p.answer], C.X);
  await r.wait(0.8);
  await r.play(p.answer);
  await r.title("[x:Still alive.]", "O can't win on the next move.");
  await r.wait(1.4);
  await r.heard();
  await r.say("Play free at utttplus.com.");
  await endCard(r, "Think you'd have [g:seen it]?", "Play free, in your browser");
  await r.save(out);
  return {
    title: `${p.choices} moves, ${p.choices - 1} lose`,
    caption: `${p.choices} legal moves and only one doesn't lose on the spot. Which did you pick? Play free at utttplus.com ${TAGS}`,
  };
}

export async function gameVideo(key: string, out: string, voice: boolean): Promise<Post> {
  const { moves } = findGame(key);
  const r = new Reel(newGame("ultimate"), { voice });
  r.v.title = "[x:X] or [o:O]? Call it now.";
  r.v.sub = "A full game in half a minute";
  r.v.footer = "[x:0] – [o:0]";
  await r.say("X or O? Call it now.");
  await r.wait(0.9);
  for (let i = 0; i < moves.length; i++) {
    const left = moves.length - i;
    if (left === 8) {
      await r.title("Last chance to [g:change your mind].");
      await r.say("Last chance to change your mind.");
    }
    if (left === 1) await r.wait(0.5);
    // Rush through the opening, then slow down as boards start to fall.
    const quiet = r.state.completed.every((w) => w === null);
    const speed = left === 1 ? 0.8 : left <= 6 ? 1.2 : quiet ? 2.8 : 1.7;
    await r.play(moves[i]!, { speed });
    const won = (who: string) => r.state.completed.filter((w) => w === who).length;
    r.v.footer = `[x:${won("X")}] – [o:${won("O")}]`;
  }
  const w = r.state.winner!;
  await r.title(
    w === "X" ? "[x:X wins it.]" : "[o:O wins it.]",
    `${lineName(winLines(r.state).meta!)}, move ${moves.length}`,
  );
  await r.say(`${w} wins it. Did you call it?`);
  await r.wait(1.8);
  await r.heard();
  await r.say("Your turn. Play free at utttplus.com.");
  await endCard(r, "Your [g:turn].", "Play a friend or the bot, free");
  await r.save(out);
  return {
    title: "X or O? Call it now",
    caption: `Did you call it? Every move decides which board the other player gets next. Play free at utttplus.com ${TAGS}`,
  };
}
