import { beforeEach, describe, expect, it } from "vitest";
import {
  addSolvedDays,
  bestMoves,
  clearUnsaved,
  nextUnsolvedPast,
  recordBotGame,
  saveArchiveSolve,
  saveDailyBest,
  saveDailySolve,
  solvedDays,
  streakOn,
  unsavedSolves,
} from "./progress";

const mv = (n: number) => Array.from({ length: n }, (_, c) => ({ b: 0, c }));

beforeEach(() => localStorage.clear());

describe("puzzle streak", () => {
  const days = ["2026-12-30", "2026-12-31", "2027-01-01"];
  it("counts back from today, across a year end", () => {
    expect(streakOn("2027-01-01", days)).toBe(3);
  });
  it("still stands the next day until that day is missed", () => {
    expect(streakOn("2027-01-02", days)).toBe(3);
    expect(streakOn("2027-01-03", days)).toBe(0);
  });
  it("ends as soon as a hint is used", () => {
    expect(streakOn("2027-01-02", days, ["2027-01-02"])).toBe(0);
  });
});

describe("solves waiting for an account", () => {
  it("keeps the shortest win and drops days the server no longer accepts", () => {
    saveDailySolve("2026-12-23", mv(6), 2);
    saveDailySolve("2026-12-23", mv(8), 3);
    expect(unsavedSolves("2026-12-23")["2026-12-23"]).toEqual({ moves: mv(6), tries: 2 });
    expect(Object.keys(unsavedSolves("2026-12-24"))).toHaveLength(1);
    expect(unsavedSolves("2026-12-25")).toEqual({});
  });
  it("clears a day once it is saved, without losing the solve", () => {
    saveDailySolve("2026-12-23", mv(6), 1);
    clearUnsaved("2026-12-23");
    expect(unsavedSolves("2026-12-23")).toEqual({});
    expect(solvedDays()).toEqual(["2026-12-23"]);
  });
  it("only reports days that are new to this browser", () => {
    expect(addSolvedDays(["2026-12-22"])).toBe(true);
    expect(addSolvedDays(["2026-12-22"])).toBe(false);
  });
});

it("keeps the best score and survives damaged storage", () => {
  saveDailyBest("2026-12-22", 7);
  saveArchiveSolve("2026-12-22", 9);
  expect(bestMoves("2026-12-22")).toBe(7);
  localStorage.setItem("uttt-puzzle-solved", "{oops");
  expect(solvedDays()).toEqual([]);
});

it("suggests the newest past puzzle not done yet", () => {
  addSolvedDays(["2026-12-22"]);
  saveArchiveSolve("2026-12-21", 6);
  expect(nextUnsolvedPast("2026-12-23")).toBe("2026-12-20");
  expect(nextUnsolvedPast("2026-12-23", "2026-12-20")).toBe("2026-12-19");
  expect(nextUnsolvedPast("2026-10-01")).toBeNull();
});

it("keeps a separate record per mode and bot, with wins in a row", () => {
  recordBotGame("ultimate", "easy", "won");
  recordBotGame("ultimate", "easy", "won");
  recordBotGame("ultimate", "hard", "lost");
  const all = recordBotGame("ultimate", "easy", "drawn");
  expect(all["ultimate:easy"]).toEqual({ won: 2, lost: 0, drawn: 1, run: 0 });
  expect(all["ultimate:hard"]).toEqual({ won: 0, lost: 1, drawn: 0, run: 0 });
});
