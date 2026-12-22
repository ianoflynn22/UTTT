import { useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { findWin, isLegal, type GameState, type Mark, type Move } from "@/lib/game";
import { placeName } from "./words";

export function MarkIcon({ mark, ghost }: { mark: Exclude<Mark, null>; ghost?: boolean }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={`mark mark-${mark === "+" ? "plus" : mark} ${ghost ? "mark-ghost" : ""}`}
      aria-hidden
    >
      {mark === "X" && <path d="M24 24 76 76M76 24 24 76" />}
      {mark === "O" && <circle cx="50" cy="50" r="28" />}
      {mark === "+" && <path d="M50 18V82M18 50H82" />}
    </svg>
  );
}

const STEPS: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

/** Below this many pixels a square is easy to miss with a finger, so it takes a second tap. */
const EASY_TAP_PX = 26;

const readCell = (el: EventTarget): Move | null => {
  const key = (el as HTMLElement).closest<HTMLElement>("[data-cell]")?.dataset["cell"];
  if (!key) return null;
  const [b, c] = key.split("-").map(Number);
  return { b: b!, c: c! };
};

export function Board({
  state,
  locked,
  onPlay,
  onConfirmNeeded,
}: {
  state: GameState;
  locked: boolean;
  onPlay: (m: Move) => void;
  /** True while a square on a small touch screen waits for its second tap. */
  onConfirmNeeded: (waiting: boolean) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [aim, setAim] = useState<Move | null>(null);
  const [tapped, setTapped] = useState<Move | null>(null);
  const { size, ultimate } = state;
  const across = ultimate ? size * size : size;
  const metaLine = ultimate && state.over ? findWin(state.meta, size)?.line : undefined;

  // While aiming at a square, outline the small board it would send the other player to.
  const destination = ultimate && !locked && aim && isLegal(state, aim) ? aim.c : null;

  const onTap = (e: MouseEvent<HTMLButtonElement>, m: Move) => {
    if (locked || !isLegal(state, m)) return;
    const touch = (e.nativeEvent as globalThis.PointerEvent).pointerType === "touch";
    const again = tapped?.b === m.b && tapped.c === m.c;
    const confirm = touch && !again && e.currentTarget.offsetWidth < EASY_TAP_PX;
    setAim(confirm ? m : null);
    setTapped(confirm ? m : null);
    onConfirmNeeded(confirm);
    if (!confirm) onPlay(m);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const step = STEPS[e.key];
    const from = readCell(e.target);
    if (!step || !from) return;
    e.preventDefault();
    const n = ultimate ? size : 1;
    const row = Math.floor(from.b / n) * size + Math.floor(from.c / size);
    const col = (from.b % n) * size + (from.c % size);
    const r = (row + step[0] + across) % across;
    const c = (col + step[1] + across) % across;
    const b = Math.floor(r / size) * n + Math.floor(c / size);
    const cell = (r % size) * size + (c % size);
    root.current?.querySelector<HTMLElement>(`[data-cell="${b}-${cell}"]`)?.focus();
  };

  return (
    <div
      ref={root}
      className={`board ${ultimate ? "ultimate" : "single"}`}
      style={{ "--size": size, "--across": across }}
      data-turn={state.over ? undefined : state.current}
      onKeyDown={onKeyDown}
      onPointerOver={(e: PointerEvent) => e.pointerType === "mouse" && setAim(readCell(e.target))}
      onPointerLeave={(e: PointerEvent) => e.pointerType === "mouse" && setAim(null)}
      onFocus={(e) => e.target.matches(":focus-visible") && setAim(readCell(e.target))}
      onBlur={() => setAim(null)}
    >
      {state.boards.map((cells, b) => {
        const done = state.completed[b];
        const open = cells.some((_, c) => isLegal(state, { b, c }));
        const line = ultimate && !done ? undefined : findWin(cells, size)?.line;
        const meta = state.meta[b];
        return (
          <div
            key={b}
            className="small"
            data-open={open || undefined}
            data-sent={(open && state.target === b) || undefined}
            data-done={(ultimate && done) || undefined}
            data-destination={destination === b || undefined}
            data-winner={metaLine?.includes(b) || undefined}
          >
            {cells.map((mark, c) => {
              const legal = !locked && isLegal(state, { b, c });
              const last = state.lastMove?.b === b && state.lastMove.c === c;
              const where = placeName(c, size) + (ultimate ? `, board ${placeName(b, size)}` : "");
              return (
                <button
                  key={c}
                  type="button"
                  data-cell={`${b}-${c}`}
                  className="cell"
                  tabIndex={legal ? 0 : -1}
                  aria-disabled={!legal}
                  aria-label={`${mark ?? "Empty"}, ${where}`}
                  data-last={last || undefined}
                  data-line={line?.includes(c) || undefined}
                  onClick={(e) => onTap(e, { b, c })}
                >
                  {mark && <MarkIcon mark={mark} />}
                  {legal && tapped?.b === b && tapped.c === c && (
                    <MarkIcon mark={state.current} ghost />
                  )}
                </button>
              );
            })}
            {ultimate && done && (
              <div className="capture">{meta ? <MarkIcon mark={meta} /> : <span>Draw</span>}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
