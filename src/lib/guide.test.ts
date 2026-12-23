import { beforeEach, describe, expect, it } from "vitest";
import { applyMove, newGame, type GameState } from "./game";
import { boardName, guideText, isNewcomer, NEWCOMER_SCRIPT, saveGuideSeen } from "./guide";

const play = (...moves: [number, number][]): GameState =>
  moves.reduce((s, [b, c]) => {
    const n = applyMove(s, { b, c });
    if (n === s) throw new Error(`illegal move ${b},${c}`);
    return n;
  }, newGame("ultimate"));

describe("who gets the guide", () => {
  const marked = () => {
    delete document.documentElement.dataset["newcomer"];
    new Function(NEWCOMER_SCRIPT)();
    return "newcomer" in document.documentElement.dataset;
  };
  beforeEach(() => localStorage.clear());

  it("is for first visits, even with a theme already chosen", () => {
    localStorage.setItem("uttt-theme", "light");
    expect([isNewcomer(), marked()]).toEqual([true, true]);
  });
  it.each(["uttt-bot-record", "uttt-puzzle-solved", "sb-abc-auth-token"])("skips %s", (key) => {
    localStorage.setItem(key, "x");
    expect([isNewcomer(), marked()]).toEqual([false, false]);
  });
  it("is shown once", () => {
    marked();
    saveGuideSeen();
    expect("newcomer" in document.documentElement.dataset).toBe(false);
    expect([isNewcomer(), marked()]).toEqual([false, false]);
  });
});

describe("what the guide says", () => {
  it("explains where each move sends the other side", () => {
    expect(guideText(play([4, 2]))).toEqual({
      title: "O must play in the top-right board",
      body: "That's because you tapped the top-right square.",
    });
    expect(guideText(play([4, 2], [2, 4]))).toEqual({
      title: "Now play in the centre board",
      body: "O tapped the centre square, so that's where you go.",
    });
  });

  // X wins the top-left board, then O sends X back to it.
  const won = play([0, 1], [1, 0], [0, 4], [4, 0], [0, 7]);
  it("says when a small board is won", () => {
    expect(guideText(won).body).toBe(
      "You won the top-left board! Win three in a row to win the game.",
    );
  });
  it("explains a free choice", () => {
    const free = applyMove(won, { b: 7, c: 0 });
    expect(free.target).toBeNull();
    expect(guideText(free).title).toBe("Play on any open board");
    expect(guideText(free).body).toContain("finished board");
  });
});

it("names boards by place on 3×3 and by number on 4×4", () => {
  expect(boardName(4, 3)).toBe("the centre board");
  expect(boardName(4, 4)).toBe("board 5");
});
