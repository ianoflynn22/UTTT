import { Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { Check } from "lucide-react";
import type { Difficulty } from "@/lib/ai";
import { MODE_INFO, type Mode } from "@/lib/game";
import type { BotRecords } from "@/lib/progress";
import { cn } from "@/lib/utils";

const LEVELS: Difficulty[] = ["easy", "medium", "hard"];
const NAME: Record<Difficulty, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };
const MODES = Object.keys(MODE_INFO) as Mode[];

/** Shown under the board after a game against a bot: the running record and the next bot to beat. */
export function BotGameDone({
  mode,
  level,
  result,
  records,
  puzzle,
  onPlay,
}: {
  mode: Mode;
  level: Difficulty;
  result: "won" | "lost" | "drawn";
  records: BotRecords;
  puzzle: { solvedToday: boolean; streak: number };
  onPlay: (mode: Mode, level: Difficulty) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  // Below the board so nothing moves under the player's finger; bring it into view on small screens.
  useEffect(() => {
    const t = setTimeout(
      () => ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
      900,
    );
    return () => clearTimeout(t);
  }, []);

  const beaten = (m: Mode, l: Difficulty) => (records[`${m}:${l}`]?.won ?? 0) > 0;
  const total = MODES.length * LEVELS.length;
  const count = MODES.flatMap((m) => LEVELS.filter((l) => beaten(m, l))).length;
  const r = records[`${mode}:${level}`] ?? { won: 0, lost: 0, drawn: 0, run: 0 };

  // After a win: the next level up in this mode, then the first unbeaten bot in another mode.
  const harder = LEVELS.slice(LEVELS.indexOf(level) + 1).find((l) => !beaten(mode, l));
  const elsewhere = MODES.flatMap((m) => LEVELS.map((l) => ({ m, l }))).find(
    ({ m, l }) => !beaten(m, l),
  );
  const next = result !== "won" ? null : harder ? { m: mode, l: harder } : (elsewhere ?? null);

  const main =
    "rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground hover:opacity-90";
  const pill = "rounded-full border px-4 py-2 text-sm hover:border-primary";
  return (
    <section
      ref={ref}
      className="mx-auto mt-4 max-w-xl scroll-mb-4 rounded-xl border bg-card p-4 text-center sm:p-5"
    >
      <h2 className="font-display text-xl font-bold">
        {result === "won"
          ? r.run > 1
            ? `${r.run} wins in a row`
            : `You beat the ${NAME[level]} bot`
          : result === "lost"
            ? `The ${NAME[level]} bot got this one`
            : `A draw with the ${NAME[level]} bot`}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {MODE_INFO[mode].name}, {NAME[level]}: {r.won} won, {r.lost} lost
        {r.drawn ? `, ${r.drawn} drawn` : ""}
      </p>

      <ul
        className="mt-4 flex justify-center gap-2 text-sm"
        aria-label={`Bots beaten in ${MODE_INFO[mode].name}`}
      >
        {LEVELS.map((l) => (
          <li
            key={l}
            className={cn(
              "flex items-center gap-1 rounded-full border px-3 py-1 text-muted-foreground",
              beaten(mode, l) && "border-player-o text-foreground",
            )}
          >
            {beaten(mode, l) && <Check className="h-4 w-4 text-player-o" aria-hidden="true" />}
            {NAME[l]}
            <span className="sr-only">{beaten(mode, l) ? " beaten" : " not beaten yet"}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">
        {count === total
          ? `You've beaten all ${total} bots.`
          : `${count} of ${total} bots beaten across all modes`}
      </p>

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {next && (
          <button type="button" className={main} onClick={() => onPlay(next.m, next.l)}>
            {next.m === mode ? `Try the ${NAME[next.l]} bot` : `Try ${MODE_INFO[next.m].name}`}
          </button>
        )}
        <button type="button" className={next ? pill : main} onClick={() => onPlay(mode, level)}>
          Play again
        </button>
        {result === "lost" && (
          <Link to="/strategy" className={pill}>
            How to win
          </Link>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2 border-t pt-4">
        <Link to="/puzzle" className={pill}>
          {puzzle.solvedToday
            ? "Today's puzzle: solved"
            : puzzle.streak
              ? `Keep your ${puzzle.streak}-day puzzle streak`
              : "Try today's puzzle"}
        </Link>
        <Link to="/online" className={pill}>
          Play online
        </Link>
      </div>
    </section>
  );
}
