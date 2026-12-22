import { chooseMove, type Difficulty } from "@/lib/ai";
import type { GameState, Move } from "@/lib/game";

type Job = { state: GameState; level: Difficulty; done: (m: Move | null) => void };

const jobs = new Map<number, Job>();
let worker: Worker | null = null;
let nextId = 0;

/** No worker (some locked-down iframes refuse them): think on the page instead. */
function giveUpOnWorker() {
  worker?.terminate();
  worker = null;
  for (const job of jobs.values()) job.done(chooseMove(job.state, job.level));
  jobs.clear();
}

export function startBot() {
  try {
    worker = new Worker(new URL("./bot.worker.ts", import.meta.url), { type: "module" });
    worker.onerror = giveUpOnWorker;
    worker.onmessage = (e: MessageEvent<{ id: number; move: Move | null }>) => {
      jobs.get(e.data.id)?.done(e.data.move);
      jobs.delete(e.data.id);
    };
  } catch {
    worker = null;
  }
}

/** The hard bot thinks for about a second, so it runs off the page to keep animations smooth. */
export function think(state: GameState, level: Difficulty): Promise<Move | null> {
  if (!worker) return Promise.resolve(chooseMove(state, level));
  return new Promise((done) => {
    const id = nextId++;
    jobs.set(id, { state, level, done });
    worker!.postMessage({ id, state, level });
  });
}
