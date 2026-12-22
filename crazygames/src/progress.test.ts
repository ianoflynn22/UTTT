import { describe, expect, it } from "bun:test";
import { EMPTY, mergeProgress, nextChallenge, parseProgress, recordWin } from "./progress";

const stars = (s: Partial<typeof EMPTY.stars>) => ({ ...EMPTY, stars: { ...EMPTY.stars, ...s } });

describe("progress", () => {
  it("survives missing or damaged saves", () => {
    for (const raw of [null, "", "null", "{", "[]", '{"stars":3}', '{"stars":{"ttt":"x"}}'])
      expect(parseProgress(raw)).toEqual(EMPTY);
    expect(parseProgress('{"stars":{"ttt":99}}').stars.ttt).toBe(3);
  });
  it("only ever raises a mode's stars", () => {
    const hard = recordWin(EMPTY, "ultimate", "hard");
    expect(hard.stars.ultimate).toBe(3);
    expect(recordWin(hard, "ultimate", "easy")).toBe(hard);
    expect(mergeProgress(hard, stars({ ttt: 2 })).stars).toEqual(
      stars({ ultimate: 3, ttt: 2 }).stars,
    );
  });
  it("offers a harder bot, then other modes, then nothing", () => {
    expect(nextChallenge(stars({ ultimate: 1 }), "ultimate")).toEqual({
      mode: "ultimate",
      level: "medium",
    });
    expect(nextChallenge(stars({ ultimate: 3 }), "ultimate")).toEqual({
      mode: "tttplus",
      level: "easy",
    });
    expect(nextChallenge(stars({ ttt: 3, ultimate: 2 }), "ttt")).toEqual({
      mode: "ultimate",
      level: "hard",
    });
    const all = stars({ ttt: 3, tttplus: 3, ultimate: 3, ultimateplus: 3 });
    expect(nextChallenge(all, "ttt")).toBeNull();
  });
});
