import { chooseMove, type Difficulty } from "@/lib/ai";
import type { GameState } from "@/lib/game";

self.onmessage = (e: MessageEvent<{ id: number; state: GameState; level: Difficulty }>) => {
  const { id, state, level } = e.data;
  self.postMessage({ id, move: chooseMove(state, level) });
};
