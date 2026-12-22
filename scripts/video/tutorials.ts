// The narrated tutorial series, in posting order: how to play each game, then strategy. Starting positions are arranged by hand;
// every move is then played by the real engine, so the rules shown are always the real rules.
import { newGame } from "../../src/lib/game";
import { C } from "./draw";
import { endCard, TAGS, type Post } from "./formats";
import { findPuzzle } from "./positions";
import { claimed, put, Reel, turn } from "./reel";
import { playOn } from "./story";

interface Tutorial {
  id: string;
  title: string;
  caption: string;
  record(r: Reel): Promise<void>;
}

const outro = async (r: Reel, say: string, title: string) => {
  await r.heard();
  await r.say(say);
  await endCard(r, title, "Free, in your browser");
};

export const TUTORIALS: Tutorial[] = [
  {
    id: "the-rule",
    title: "How to play Ultimate Tic-Tac-Toe",
    caption:
      "How to play Ultimate Tic-Tac-Toe: your square picks their board, and three boards in a row wins.",
    async record(r) {
      r.set(newGame("ultimate"));
      r.v.title = "Tic-tac-toe, with [g:one extra rule].";
      r.v.sub = "How to play Ultimate Tic-Tac-Toe";
      await r.say("This is Ultimate Tic-Tac-Toe. It's tic-tac-toe with one extra rule.");
      await r.heard();
      await r.title("[x:X] plays top-right.");
      await r.say("Nine small boards. Say X plays the top right square of the middle one.");
      r.mark([{ b: 4, c: 2 }], C.X);
      await r.wait(2.4);
      await r.play({ b: 4, c: 2 });
      await r.heard();
      await r.title("So [o:O] must play top-right.");
      await r.say(
        "Then O has to play in the top right board. The square you pick is the board they get.",
      );
      await r.heard();
      await r.title("[o:O] picks bottom-left…");
      await r.say("O picks bottom left, so X goes to the bottom left board.");
      await r.wait(0.4);
      await r.play({ b: 2, c: 6 });
      await r.title("…so [x:X] goes bottom-left.");
      await r.heard();
      await r.title("Every move is also [g:an order].");
      await r.say(
        "So every move does two jobs. It takes a square, and it tells the other player where to go.",
      );
      for (const m of [
        { b: 6, c: 1 },
        { b: 1, c: 3 },
        { b: 3, c: 8 },
      ]) {
        await r.play(m);
        await r.wait(0.8);
      }
      await r.heard();
      // The same game carries on: fast-forward to X's first small board, then to the win.
      const { steps } = playOn(r.state, 15269);
      const first = 9;
      await r.title("A few moves later…");
      await r.skim(steps.slice(0, first), 2.6);
      await r.title("3 squares in a row wins [x:a small board].");
      await r.say("Get three in a row to win a small board.");
      r.mark([steps[first]!.move], C.X);
      await r.wait(1.4);
      await r.play(steps[first]!.move);
      await r.heard();
      await r.skim(steps.slice(first + 1, -1), 2.6);
      await r.title("3 boards in a row wins [g:the game].");
      await r.say("Win three of those boards in a row, and you win the game.");
      r.mark([steps.at(-1)!.move], C.X);
      await r.wait(2);
      await r.play(steps.at(-1)!.move);
      r.expectWinner("X");
      await r.heard();
      await outro(r, "Try it at utttplus.com.", "Your square. [g:Their board.]");
    },
  },
  {
    id: "wild-cards",
    title: "How to play Tic-Tac-Toe Plus",
    caption:
      "How to play Tic-Tac-Toe Plus: four in a row, and any move can turn into a + that counts for both players.",
    async record(r) {
      r.set(newGame("tttplus"));
      r.v.title = "Tic-tac-toe with [g:wild cards].";
      r.v.sub = "How to play Tic-Tac-Toe Plus";
      await r.say("This is Tic-Tac-Toe Plus. It's four by four, and you need four in a row.");
      await r.play({ b: 0, c: 5 });
      await r.wait(0.4);
      await r.play({ b: 0, c: 6 });
      await r.heard();
      await r.title("1 move in 6 turns into a [g:+].");
      await r.say("Every move has a one in six chance of turning into a gold plus.");
      await r.wait(1.8);
      await r.play({ b: 0, c: 10 }, { rng: [0] });
      await r.heard();
      await r.title("A [g:+] counts for [x:X] and [o:O].");
      await r.say("A plus counts for both players. So the one you made can win it for them.");
      await r.wait(0.5);
      await r.play({ b: 0, c: 9 });
      await r.wait(0.5);
      await r.play({ b: 0, c: 0 });
      await r.wait(0.5);
      await r.play({ b: 0, c: 3 });
      await r.heard();
      await r.title("[x:X], [x:X], [g:+]… one more.");
      await r.say("X has two here, plus the wild card. One more makes four.");
      r.mark([{ b: 0, c: 15 }], C.X);
      await r.heard();
      await r.play({ b: 0, c: 15 });
      r.expectWinner("X");
      await r.title("[x:X wins.]", "Three Xs and a wild card");
      await r.wait(1);
      await outro(r, "Play it at utttplus.com.", "Luck [g:and] nerve.");
    },
  },
  {
    id: "the-big-one",
    title: "How to play Ultimate Tic-Tac-Toe Plus",
    caption: "How to play Ultimate Tic-Tac-Toe Plus: 16 boards, 256 squares and wild cards.",
    async record(r) {
      r.set(newGame("ultimateplus"));
      r.v.title = "[g:256 squares] of tic-tac-toe.";
      r.v.sub = "How to play Ultimate Tic-Tac-Toe Plus";
      await r.say(
        "This is Ultimate Tic-Tac-Toe Plus. Sixteen boards. Two hundred and fifty six squares.",
      );
      await r.heard();
      await r.title("Same rule: your square, [g:their board].");
      await r.say("The rule is the same. The square you play picks the board they play in.");
      await r.wait(0.6);
      await r.play({ b: 5, c: 10 });
      await r.wait(0.3);
      await r.play({ b: 10, c: 3 });
      await r.heard();
      await r.title("[g:+] works for both sides.");
      await r.say("Any move can turn into a plus, and a plus counts for both players.");
      await r.wait(1);
      await r.play({ b: 3, c: 6 }, { rng: [0] });
      await r.heard();
      // The same game carries on, fast-forwarded between the three moments that matter.
      const { steps } = playOn(r.state, 1836);
      const [won, wild] = [29, 39];
      await r.title("Fast-forward a bit…");
      await r.skim(steps.slice(0, won), 6);
      await r.title("4 in a row wins [x:a board].");
      await r.say("Four in a row wins a board.");
      r.mark([steps[won]!.move], C.X);
      await r.wait(1.1);
      await r.play(steps[won]!.move, { rng: steps[won]!.rng });
      await r.heard();
      await r.skim(steps.slice(won + 1, wild), 6);
      await r.title("A won board can turn into a [g:+] too.");
      await r.say("But a board you win can turn into a plus as well.");
      r.mark([steps[wild]!.move], C.X);
      await r.wait(1.4);
      await r.play(steps[wild]!.move, { rng: steps[wild]!.rng });
      if (r.state.meta[steps[wild]!.move.b] !== "+") throw new Error("That board should be a plus");
      await r.heard();
      await r.title("That board counts for [x:X] and [o:O].");
      await r.say("Then the whole board counts for both players.");
      r.outline([steps[wild]!.move.b]);
      await r.heard();
      r.v.boards = [];
      await r.skim(steps.slice(wild + 1, -1), 6);
      await r.title("4 boards in a row wins [g:everything].");
      await r.say("Four boards in a row wins the whole thing.");
      r.mark([steps.at(-1)!.move], C.X);
      await r.wait(1.4);
      await r.play(steps.at(-1)!.move, { rng: steps.at(-1)!.rng });
      r.expectWinner("X");
      await r.heard();
      await r.title("[x:X wins.]");
      await r.wait(0.8);
      await outro(r, "Bring a friend. It's at utttplus.com.", "Can you [g:keep track]?");
    },
  },
  {
    id: "how-to-win",
    title: "How you actually win",
    caption: "Three squares win a board. Three boards win the game.",
    async record(r) {
      let s = newGame("ultimate");
      s = claimed(s, 0, "X", [0, 1, 2]);
      s = claimed(s, 1, "O", [2, 4, 6]);
      s = put(s, 0, { 4: "O", 7: "O" });
      s = put(s, 1, { 0: "X", 8: "X" });
      s = put(s, 4, { 0: "X", 4: "X", 1: "O", 5: "O" });
      s = put(s, 8, { 2: "X", 5: "X", 0: "O", 4: "O" });
      s = put(s, 3, { 4: "O" });
      s = put(s, 5, { 0: "X" });
      r.set(turn(s, "X", 4));
      r.v.title = "How do you [g:win] nine boards?";
      await r.say("Nine boards at once. So how do you win? You don't need all nine.");
      await r.heard();
      await r.title("3 in a row wins a [x:small board].");
      await r.say("Three in a row wins a small board, just like normal tic-tac-toe.");
      r.mark([{ b: 4, c: 8 }], C.X);
      await r.wait(1.4);
      await r.play({ b: 4, c: 8 });
      await r.heard();
      await r.title("That board is [x:X's] now.", "Nobody can play in it again");
      await r.say("That whole board now belongs to X, and nobody can play in it again.");
      await r.heard();
      await r.title("3 boards in a row wins [g:the game].");
      await r.say("Win three small boards in a row, and you win the game.");
      await r.play({ b: 8, c: 7 });
      await r.play({ b: 7, c: 2 });
      await r.play({ b: 2, c: 8 });
      r.outline([0, 4, 8], C.X);
      await r.heard();
      r.v.boards = [];
      r.mark([{ b: 8, c: 8 }], C.X);
      await r.title("[x:X] needs one more.");
      await r.say("X has two on this diagonal. One more square finishes the third.");
      await r.wait(1.6);
      await r.play({ b: 8, c: 8 });
      r.expectWinner("X");
      await r.title("[x:X wins.]");
      await r.heard();
      await outro(r, "Play your first game at utttplus.com.", "Now you know [g:the rules].");
    },
  },
  {
    id: "free-move",
    title: "The free move",
    caption: "Send someone to a finished board and they can play anywhere. Don't.",
    async record(r) {
      let s = newGame("ultimate");
      s = claimed(s, 0, "X", [0, 4, 8]);
      s = put(s, 0, { 1: "O", 2: "O" });
      s = put(s, 4, { 2: "X", 4: "X", 0: "O", 5: "O" });
      s = put(s, 3, { 4: "X", 8: "O" });
      s = put(s, 8, { 4: "O", 0: "O", 1: "X" });
      s = put(s, 1, { 8: "O", 3: "X" });
      r.set(turn(s, "O", 3));
      r.v.title = "The most [g:expensive] mistake.";
      await r.say("Here's the most expensive mistake new players make.");
      await r.heard();
      await r.title("[x:X] already won this board.");
      r.outline([0], C.X);
      await r.say("X has already won the top left board, so it's closed.");
      await r.heard();
      r.v.boards = [];
      await r.title("[o:O] plays top-left anyway.");
      await r.say("Now O plays a top left square. That should send X to the top left board.");
      r.mark([{ b: 3, c: 0 }], C.O);
      await r.wait(0.9);
      await r.play({ b: 3, c: 0 });
      await r.heard();
      await r.title("It's closed, so [x:X] plays [g:anywhere].");
      await r.say("But it's closed. So X gets a free move, and can play in any open board.");
      await r.heard();
      await r.title("[x:X] takes the centre.");
      await r.say("X goes straight for the centre, and wins it.");
      r.mark([{ b: 4, c: 6 }], C.X);
      await r.wait(0.9);
      await r.play({ b: 4, c: 6 });
      await r.heard();
      await r.title("Don't send them to a [o:finished board].");
      await r.say(
        "Before you play, check the board you're sending them to. If it's finished, think again.",
      );
      await outro(r, "Practise at utttplus.com.", "Check where you [g:send them].");
    },
  },
  {
    id: "look-first",
    title: "Look before you take a board",
    caption: "Winning a small board can lose you the game. Here's how.",
    async record(r) {
      const p = findPuzzle("trap", "look-first-3");
      r.set(p.start);
      r.v.title = "Winning a board can [o:lose the game].";
      await r.say("X can win a small board right now. It's a terrible idea.");
      r.mark([p.bait!], C.X);
      await r.heard();
      await r.title("[x:X] takes the board…");
      await r.say("Watch what happens if X takes it.");
      await r.play(p.bait!);
      await r.heard();
      await r.title("…and sends [o:O] here.");
      await r.say("The move sends O exactly where O wants to be. And O wins.");
      r.mark([p.punish!], C.O);
      await r.wait(2);
      await r.play(p.punish!, { shake: true });
      r.expectWinner("O");
      await r.heard();
      await r.rewind(p.start);
      await r.title("Ask first: [g:where does this send them?]");
      await r.say("So before every move, ask one question. Where does this send them?");
      await r.heard();
      await r.title("[x:This] is the safe move.");
      r.mark([p.answer], C.X);
      await r.say("This square wins nothing, but O can't win from there. X is still in the game.");
      await r.wait(1);
      await r.play(p.answer);
      await outro(r, "Test yourself at utttplus.com.", "Look [g:before] you take.");
    },
  },
  {
    id: "the-centre",
    title: "Why the centre square can backfire",
    caption: "The best square in tic-tac-toe is a gift in this version.",
    async record(r) {
      let s = newGame("ultimate");
      s = put(s, 4, { 0: "O", 2: "X" });
      s = put(s, 0, { 8: "X" });
      s = put(s, 2, { 1: "O" });
      r.set(turn(s, "X", 1));
      r.v.title = "The centre square can [o:backfire].";
      await r.say(
        "In normal tic-tac-toe, the centre square is the best one. Here, it can backfire.",
      );
      r.mark([{ b: 1, c: 4 }], C.X);
      await r.heard();
      await r.title("Centre square, [g:centre board].");
      await r.say("Play a centre square, and you send O to the centre board.");
      await r.play({ b: 1, c: 4 });
      await r.heard();
      await r.title("It sits on [g:4 winning lines].");
      await r.say(
        "The centre board is on four winning lines. A row, a column, and both diagonals. No other board has that many.",
      );
      for (const line of [
        [3, 4, 5],
        [1, 4, 7],
        [0, 4, 8],
        [2, 4, 6],
      ]) {
        r.outline(line);
        r.sfx("tick", 1.5);
        await r.wait(1.25);
      }
      r.v.boards = [];
      await r.heard();
      await r.title("And gives [o:O] another turn there.");
      await r.say("So every centre square you take gives O another turn in the best board.");
      await r.play({ b: 4, c: 4 });
      await r.heard();
      await r.title("Send them to the [x:edges] instead.");
      await r.say("The four edge boards are on just two lines each. Early on, send O there.");
      r.outline([1, 3, 5, 7], C.X);
      await r.heard();
      r.v.boards = [];
      await outro(r, "Try it at utttplus.com.", "Don't hand over [g:the middle].");
    },
  },
  {
    id: "give-one-up",
    title: "Lose a board on purpose",
    caption: "Sometimes the best move is letting them win one.",
    async record(r) {
      let s = newGame("ultimate");
      s = claimed(s, 0, "X", [0, 3, 6]);
      s = put(s, 0, { 1: "O", 4: "O" });
      s = put(s, 1, { 3: "O", 5: "O", 0: "X" });
      s = put(s, 4, { 0: "X", 4: "X", 1: "O", 6: "O" });
      s = put(s, 5, { 0: "O", 8: "X" });
      s = put(s, 8, { 0: "X", 7: "O" });
      r.set(turn(s, "X", 5));
      r.v.title = "Lose a board [g:on purpose].";
      await r.say("Good players sometimes let you win a board. Here's why.");
      await r.heard();
      await r.title("[o:O] is one square from this board.");
      r.outline([1], C.O);
      await r.say(
        "O needs one more square to win the top board. And X is about to send them there.",
      );
      await r.heard();
      r.v.boards = [];
      await r.title("[x:X] lets it happen.");
      await r.play({ b: 5, c: 1 });
      await r.title("[o:O] takes the bait.");
      await r.say(
        "O grabs it with a centre square. But a centre square sends X to the centre board.",
      );
      await r.wait(0.5);
      await r.play({ b: 1, c: 4 });
      await r.heard();
      await r.title("[x:X] wins the [g:centre].");
      await r.say("And that's the one X wanted. X takes the centre.");
      r.mark([{ b: 4, c: 8 }], C.X);
      await r.wait(1.2);
      await r.play({ b: 4, c: 8 });
      await r.heard();
      await r.title("One edge board for [x:the centre].", "X now has two in a row");
      await r.say(
        "X gave up an edge board and got the centre, with two in a row on the diagonal. Good trade.",
      );
      r.outline([0, 4, 8], C.X);
      await r.heard();
      r.v.boards = [];
      await outro(r, "Try it on the bot at utttplus.com.", "Trade [g:up].");
    },
  },
];

export async function tutorialVideo(id: string, out: string, voice: boolean): Promise<Post> {
  const i = TUTORIALS.findIndex((t) => t.id === id);
  const t = TUTORIALS[i];
  if (!t) throw new Error(`Unknown tutorial "${id}"`);
  const r = new Reel(newGame("ultimate"), { voice });
  await t.record(r);
  await r.save(out);
  return {
    title: `Tutorial ${i + 1}: ${t.title}`,
    caption: `${t.caption} Play free at utttplus.com ${TAGS}`,
  };
}
