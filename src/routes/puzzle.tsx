import { createFileRoute, Link } from "@tanstack/react-router";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { applyMove, isLegal, type GameState, type Move } from "@/lib/game";
import { ARCHIVE_START, dailyPuzzle, dateKey, defenderReply, hintMove, type DailyPuzzle } from "@/lib/puzzle";
import { BoardView, markClass } from "@/components/GameBoard";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/hooks/use-session";
import { PuzzleDone } from "@/components/PuzzleDone";
import { useSaveSolves } from "@/components/PuzzleSync";
import {
  archiveBests,
  bestMoves,
  currentStreak,
  hintedDays,
  markHinted,
  PROGRESS_EVENT,
  saveArchiveSolve,
  saveDailyBest,
  saveDailySolve,
  solvedDays,
} from "@/lib/progress";
import { flag } from "@/lib/countries";

export const Route = createFileRoute("/puzzle")({
  validateSearch: (s: Record<string, unknown>): { date?: string } =>
    typeof s["date"] === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s["date"]) ? { date: s["date"] } : {},
  staticData: { sitemap: true },
  // The day is chosen here so the server sends the real position, not a loading message.
  loaderDeps: ({ search }) => ({ date: search.date }),
  loader: ({ deps: { date } }) => {
    const now = dateKey();
    const archive = !!date && date < now && date >= ARCHIVE_START;
    return { day: archive ? date : now, archive };
  },
  head: () => ({
    meta: [
      { title: "Daily Ultimate Tic-Tac-Toe Puzzle — UTTT+" },
      {
        name: "description",
        content: "A new Ultimate Tic-Tac-Toe puzzle every day. Beat the defender and win the game in 5+ moves.",
      },
      { property: "og:title", content: "Daily Ultimate Tic-Tac-Toe Puzzle" },
      { property: "og:description", content: "Beat the defender in 5+ moves. New puzzle every day." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: "https://utttplus.com/og-image.png" },
      { name: "twitter:image", content: "https://utttplus.com/og-image.png" },
    ],
    links: [{ rel: "canonical", href: "https://utttplus.com/puzzle" }],
  }),
  component: PuzzlePage,
});

type Row = { user_id: string; username: string; country: string; current_streak: number; best_streak: number };
type ScoreRow = { user_id: string; username: string; country: string; moves: number; tries: number };

function PuzzlePage() {
  const loaded = Route.useLoaderData();
  const [key, setKey] = useState(loaded.day);
  const puzzle = useMemo(() => dailyPuzzle(key), [key]);
  const [state, setState] = useState<GameState>(puzzle.start);
  const [mine, setMine] = useState<Move[]>([]);
  const [line, setLine] = useState<Move[]>([]);
  const [result, setResult] = useState<"solved" | "wrong" | null>(null);
  const [replying, setReplying] = useState(false);
  const [tries, setTries] = useState(0);
  const [streak, setStreak] = useState(0);
  const [step, setStep] = useState<number | null>(null);
  const [hinted, setHinted] = useState(false);
  const [banked, setBanked] = useState(false);
  const [best, setBest] = useState<number | null>(null);
  const [lastScore, setLastScore] = useState<number | null>(null);
  const [hint, setHint] = useState<Move | null>(null);
  const user = useUser();
  const saveSolves = useSaveSolves();
  const { date } = Route.useSearch();
  const [archive, setArchive] = useState(loaded.archive);
  // Pending bot reply or reset; cancelled when the page switches to another puzzle.
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // The current day. Moves on when a tab left open overnight is looked at again.
  const [today, setToday] = useState(() => dateKey());
  // The day it was when the puzzle on screen was loaded.
  const loadedDay = useRef(today);
  // Bumped to load the puzzle again from saved progress.
  const [reload, setReload] = useState(0);
  const doneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const now = dateKey();
    const isPast = !!date && date < now && date >= ARCHIVE_START;
    setArchive(isPast);
    const k = isPast ? date! : now;
    clearTimeout(timer.current);
    setToday(now);
    loadedDay.current = now;
    setReplying(false);
    setHint(null);
    setKey(k);
    setMine([]);
    setLine([]);
    setStep(null);
    setLastScore(null);
    setTries(0);
    const solved = solvedDays().includes(k);
    setResult(solved ? "solved" : null);
    setHinted(hintedDays().includes(k));
    setBanked(solved || (isPast && typeof archiveBests()[k] === "number"));
    setBest(bestMoves(k));
    setStreak(currentStreak(now));
    return () => clearTimeout(timer.current);
  }, [date, reload]);

  // Solves can arrive from the player's account, and a new puzzle starts at midnight UTC. Neither may
  // interrupt an attempt: then only the streak and the day are updated.
  const busy = mine.length > 0 && result !== "solved";
  const justSolved = lastScore !== null;
  useEffect(() => {
    const refresh = () => {
      setStreak(currentStreak());
      if (!busy && !justSolved) setReload((n) => n + 1);
    };
    const newDay = () => {
      if (document.visibilityState !== "visible" || dateKey() === loadedDay.current) return;
      setToday(dateKey());
      setStreak(currentStreak());
      if (!busy) setReload((n) => n + 1);
    };
    // At midnight with the page on screen, only offer the new puzzle rather than swapping it in.
    const tick = setInterval(() => setToday(dateKey()), 30_000);
    window.addEventListener(PROGRESS_EVENT, refresh);
    document.addEventListener("visibilitychange", newDay);
    return () => {
      clearInterval(tick);
      window.removeEventListener(PROGRESS_EVENT, refresh);
      document.removeEventListener("visibilitychange", newDay);
    };
  }, [busy, justSolved]);

  // The end screen sits below the board; bring it into view on small screens after a win.
  useEffect(() => {
    if (!justSolved) return;
    const t = setTimeout(() => doneRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 900);
    return () => clearTimeout(t);
  }, [justSolved]);

  useEffect(() => {
    setState(puzzle.start);
  }, [puzzle]);

  // Winning line to replay: the player's own if they just solved it, otherwise the stored solution.
  const replayLine = line.length && result === "solved" ? line : puzzle.line;
  const frames = useMemo(() => {
    const f = [puzzle.start];
    for (const m of replayLine) f.push(applyMove(f[f.length - 1]!, m));
    return f;
  }, [puzzle, replayLine]);

  const side = puzzle.start.current;
  const reset = () => {
    setState(puzzle.start);
    setMine([]);
    setLine([]);
    setResult(null);
  };
  // Play the same puzzle again to try to win it in fewer moves. The solve and the streak stay banked.
  const retry = () => {
    setStep(null);
    setLastScore(null);
    reset();
  };

  const useHint = () => {
    if (
      !archive &&
      !hinted &&
      !window.confirm("Using a hint ends your current streak, and today won't count towards a new one. Show a hint?")
    )
      return;
    if (archive) setHinted(true);
    else if (!hinted) {
      markHinted(key);
      setHinted(true);
      setStreak(0);
    }
    setHint(hintMove(puzzle, state, line));
  };

  const play = (mv: Move) => {
    if (result !== null || replying || !isLegal(state, mv)) return;
    setHint(null);
    const n = applyMove(state, mv);
    const nextMine = [...mine, mv];
    setState(n);
    setMine(nextMine);
    setLine((l) => [...l, mv]);
    if (n.over) {
      if (n.winner !== side) {
        setResult("wrong");
        setTries((t) => t + 1);
        timer.current = setTimeout(reset, 1400);
        return;
      }
      setResult("solved");
      setStep(null);
      const score = nextMine.length;
      setLastScore(score);
      setBanked(true);
      if (archive) {
        // Archive puzzles are practice: saved on this device only, never streaks or leaderboards.
        saveArchiveSolve(key, score);
        setBest((b) => (b === null ? score : Math.min(b, score)));
        return;
      }
      saveDailyBest(key, score);
      setBest((b) => (b === null ? score : Math.min(b, score)));
      track("puzzle_solved", { tries: tries + 1, hinted, moves: score });
      // A hinted day never counts: no saved solve, so the streak stays broken.
      if (hinted) return;
      saveDailySolve(key, nextMine, tries + 1);
      setStreak(currentStreak());
      if (user) void saveSolves();
      return;
    }
    setReplying(true);
    timer.current = setTimeout(() => {
      const r = defenderReply(n, nextMine.length - 1);
      const k = applyMove(n, r);
      setState(k);
      setLine((l) => [...l, r]);
      setReplying(false);
      if (k.over) {
        setResult("wrong");
        setTries((t) => t + 1);
        timer.current = setTimeout(reset, 1400);
      }
    }, 500);
  };

  const solved = result === "solved";
  // Sent to one board: point at the square. Free choice: point at the board.
  const freeChoice = state.target === null || state.completed[state.target] !== null;
  const shownStep = step ?? frames.length - 1;
  const shown = solved ? (frames[shownStep] ?? state) : state;

  return (
    <main className="min-h-screen px-4 py-8">
      <div className="mx-auto max-w-5xl text-center">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">
          {archive ? "Archive puzzle · practice" : "Daily puzzle"} · {key}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold">
          <span className={cn(markClass(side))}>{side}</span> to play and win
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Beat the Bot from this position. Par is {puzzle.attackerMoves} moves — can you find a faster win? Lose or draw
          and it resets.{" "}
          {archive ? (
            "Practice only — doesn't affect your streak."
          ) : (
            <>
              Streak: <span className="font-mono text-primary">{streak}</span>
            </>
          )}
        </p>
        <p className="mt-2 hidden text-sm newcomer:block">
          <Link to="/" className="font-bold text-primary underline">
            New to this game? Learn it in one easy game first
          </Link>
        </p>
        <p className="mt-3 min-h-7 font-display text-lg font-bold" aria-live="polite">
          {solved
            ? lastScore ?? best
              ? `Solved in ${lastScore ?? best} of your moves.`
              : "Solved!"
            : result === "wrong"
              ? "The Bot held on — try again."
              : replying
                ? "Bot is replying…"
                : mine.length
                  ? `Your moves: ${mine.length}`
                  : banked
                    ? `Playing again — your best is ${best ?? "–"}`
                    : ""}
        </p>
        <BoardView
          state={shown}
          locked={result !== null || replying}
          onPlay={play}
          hintBoard={!solved && hint && freeChoice ? hint.b : null}
          hintCell={!solved && hint && !freeChoice ? hint : null}
        />
        {solved && (
          <>
            <div className="mt-3 flex items-center justify-center gap-2 font-mono text-sm">
              {(
                [
                  ["⏮", "First move", 0],
                  ["◀", "Previous move", Math.max(0, shownStep - 1)],
                  ["▶", "Next move", Math.min(frames.length - 1, shownStep + 1)],
                  ["⏭", "Last move", frames.length - 1],
                ] as const
              ).map(([icon, name, to], i) => (
                <Fragment key={name}>
                  {i === 2 && (
                    <span className="min-w-24 text-muted-foreground">
                      Move {shownStep} / {frames.length - 1}
                    </span>
                  )}
                  <button onClick={() => setStep(to)} className="rounded border px-3 py-2" aria-label={name}>
                    {icon}
                  </button>
                </Fragment>
              ))}
            </div>
            <div ref={doneRef} className="scroll-mb-4">
              <PuzzleDone
                day={key}
                today={today}
                archive={archive}
                hinted={hinted}
                signedIn={user !== null}
                summary={`${best === null ? "" : `Your best: ${best} moves. `}Par: ${puzzle.attackerMoves}.`}
                onNewPuzzle={() => setReload((n) => n + 1)}
                countdown={<NextPuzzleCountdown />}
                actions={
                  <>
                    <ShareResult
                      day={key}
                      moves={lastScore ?? best}
                      tries={lastScore === null ? null : tries + 1}
                      hinted={hinted}
                      final={frames[frames.length - 1]!}
                      puzzle={puzzle}
                    />
                    <button
                      onClick={retry}
                      className="rounded-full border border-primary px-4 py-1.5 font-bold text-primary"
                    >
                      Try to beat it
                    </button>
                  </>
                }
              />
            </div>
          </>
        )}
        {!solved && !banked && result === null && !replying && (
          <button onClick={useHint} className="mt-3 mr-2 rounded-full border px-4 py-1.5 text-sm text-muted-foreground">
            Hint{hinted ? "" : " (ends streak)"}
          </button>
        )}
        {hinted && !solved && (
          <p className="mt-2 text-xs text-muted-foreground">Hint used — today won't count towards your streak.</p>
        )}
        {!solved && mine.length > 0 && result === null && !replying && (
          <button onClick={reset} className="mt-3 rounded-full border px-4 py-1.5 text-sm text-muted-foreground">
            Restart puzzle
          </button>
        )}
        <TodayScores day={key} signedIn={!!user} countdown={!solved || archive} />
        {/* Signed out, this is only a sign-in line, which the end screen already has. */}
        {(user || !solved || archive) && <StreakBoard signedIn={!!user} />}
        <p className="mt-6">
          <Link to="/" className="rounded-full border px-4 py-1.5 text-sm text-muted-foreground hover:text-foreground">
            Play a full game →
          </Link>
        </p>
        <PuzzleGuide />
      </div>
    </main>
  );
}

/** Explains the puzzle under the board, for people (and search engines) landing here first. */
function PuzzleGuide() {
  return (
    <section className="mx-auto mt-12 max-w-2xl space-y-3 border-t pt-8 text-left leading-relaxed text-muted-foreground [&_a]:underline [&_a:hover]:text-foreground [&_h2]:pt-4 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground">
      <h2>How the daily puzzle works</h2>
      <p>
        You join an Ultimate Tic-Tac-Toe game part-way through and have to win it from there. The square you pick
        decides which small board the Bot plays in next, and its square decides yours. Win three small boards in a
        row to win the game. If you lose or draw, the position resets and you can try again.
      </p>
      <p>
        Everyone gets the same position each day, and a new one appears at midnight UTC. The Bot always answers the
        same moves in the same way, so you can learn from a failed attempt and change one move at a time.
      </p>
      <h2>What par means</h2>
      <p>
        Before a position is used, the site plays it out to check that it can be won in five to twelve of your own
        moves. Par is the length of the win it found. It isn't always the shortest one, so beating par is possible on
        some days.
      </p>
      <h2>How to find the win</h2>
      <ul className="list-disc space-y-2 pl-5">
        <li>Look at the big board first. Which small boards would complete a line of three for you?</li>
        <li>Before each move, check where it sends the Bot. A good square is a bad one if it hands over a board.</li>
        <li>Avoid sending the Bot to a finished board, because it can then play anywhere.</li>
        <li>Watch which squares the Bot chooses after a failed try, then use its replies to steer the game.</li>
      </ul>
      <p>
        The <Link to="/strategy">strategy guide</Link> covers these ideas in more depth, and the{" "}
        <Link to="/how-to-play">rules</Link> explain the game from the start. You can replay older positions in the{" "}
        <Link to="/puzzle/archive">puzzle archive</Link>.
      </p>
      <h2>Streaks and hints</h2>
      <p>
        Solving the puzzle on the day adds to your streak. Using a hint ends the streak, and that day doesn't count
        towards a new one. Past puzzles are for practice and never change it.
      </p>
    </section>
  );
}

function shareText(day: string, moves: number | null, tries: number | null, hinted: boolean, final: GameState) {
  const grid = [0, 1, 2]
    .map((r) =>
      [0, 1, 2]
        .map((c) => {
          const v = final.completed[r * 3 + c];
          return v === "X" ? "🟥" : v === "O" ? "🟩" : v === "D" ? "⬜" : "⬛";
        })
        .join(""),
    )
    .join("\n");
  return `UTTT+ Daily Puzzle ${day}\nSolved${moves === null ? "" : ` in ${moves} moves`}${tries === null ? "" : ` · ${tries} ${tries === 1 ? "try" : "tries"}`}${hinted ? " · hint used" : ""}\n${grid}\nhttps://utttplus.com/puzzle/${day}`;
}

function ShareResult({
  day,
  moves,
  tries,
  hinted,
  final,
  puzzle,
}: {
  day: string;
  moves: number | null;
  tries: number | null;
  hinted: boolean;
  final: GameState;
  puzzle?: DailyPuzzle | null;
}) {
  const [copied, setCopied] = useState(false);
  const [preview, setPreview] = useState(false);
  const [showAdminMoves, setShowAdminMoves] = useState(false);
  const user = useUser();
  const { data: isAdmin } = useQuery({
    queryKey: ["my-roles", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", user!.id);
      return (data ?? []).some((r) => r.role === "admin");
    },
  });
  const text = shareText(day, moves, tries, hinted, final);
  const copy = async () => {
    // On phones, open the share sheet (WhatsApp, Messages, etc.); elsewhere, copy to the clipboard.
    const coarse = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
    if (coarse && typeof navigator.share === "function") {
      try {
        await navigator.share({ text });
        track("puzzle_share", { day, moves: moves ?? undefined, method: "share_sheet" });
        return;
      } catch (e) {
        if ((e as Error)?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    track("puzzle_share", { day, moves: moves ?? undefined });
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <>
      <button
        onClick={copy}
        className="rounded-full bg-primary px-5 py-1.5 font-bold text-primary-foreground shadow-sm transition hover:opacity-90"
      >
        {copied ? "Copied!" : "Share result"}
      </button>
      <button
        onClick={() => setPreview((p) => !p)}
        className="rounded-full border px-4 py-1.5 text-muted-foreground hover:text-foreground"
      >
        {preview ? "Hide preview" : "Preview text"}
      </button>
      {preview && (
        <pre className="basis-full mx-auto mt-3 max-w-xs whitespace-pre-wrap rounded-xl border bg-card p-3 text-left font-mono text-xs">
          {text}
        </pre>
      )}
      {isAdmin && puzzle && (
        <>
          <button
            onClick={() => setShowAdminMoves((s) => !s)}
            className="rounded-full border border-amber-500/40 px-3 py-1 text-xs font-mono text-amber-500 hover:bg-amber-500/10"
          >
            {showAdminMoves ? "Hide Par moves" : `View Par line (${puzzle.attackerMoves} moves)`}
          </button>
          {showAdminMoves && (
            <div className="basis-full mx-auto mt-2 max-w-sm rounded-xl border border-amber-500/30 bg-card p-3 text-left font-mono text-xs">
              <div className="font-bold text-amber-500 mb-1.5">Winning sequence (board, cell):</div>
              <div className="flex flex-wrap gap-1.5">
                {puzzle.line.map((m, idx) => (
                  <span
                    key={idx}
                    className={`rounded px-1.5 py-0.5 ${
                      idx % 2 === 0 ? "bg-primary/20 text-foreground font-semibold" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {idx % 2 === 0 ? "You" : "Bot"}: B{m.b + 1} C{m.c + 1}
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
function TodayScores({ day, signedIn, countdown }: { day: string; signedIn: boolean; countdown: boolean }) {
  const { data } = useQuery({
    queryKey: ["puzzle-day-scores", day],
    enabled: signedIn,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("puzzle_day_scores", { _day: day });
      if (error) throw error;
      return (data ?? []) as ScoreRow[];
    },
  });
  const next = countdown && (
    <div className="mt-10">
      <NextPuzzleCountdown />
    </div>
  );
  if (!signedIn) return next;
  const rows = data ?? [];
  return (
    <>
      {next}
      <section className="mx-auto mt-4 max-w-3xl rounded-xl border bg-card p-4 text-left">
        <h2 className="font-display text-base font-bold">Today's best scores</h2>
        <p className="mt-1 text-xs text-muted-foreground">Fewest of your own moves to win today's puzzle.</p>
        <ol className="mt-3 space-y-1 text-sm">
          {rows.length === 0 && <li className="text-muted-foreground">No scores yet — be the first.</li>}
          {rows.map((r, i) => (
            <li key={r.user_id} className="flex justify-between">
              <span>
                <span className="mr-2 font-mono text-muted-foreground">{i + 1}.</span>
                {flag(r.country)} {r.username}
              </span>
              <span className="font-display font-bold text-primary">{r.moves}</span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

function StreakBoard({ signedIn }: { signedIn: boolean }) {
  const { data } = useQuery({
    queryKey: ["puzzle-streaks"],
    enabled: signedIn,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("puzzle_streaks");
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });
  if (!signedIn) {
    return (
      <p className="mt-8 text-sm text-muted-foreground">
        <Link to="/auth" className="underline">
          Sign in
        </Link>{" "}
        to save your streak from today on and join the streak leaderboard.
      </p>
    );
  }
  const rows = data ?? [];
  const top = (k: "current_streak" | "best_streak") =>
    [...rows]
      .filter((r) => r[k] > 0)
      .sort((a, b) => b[k] - a[k])
      .slice(0, 10);
  return (
    <section className="mx-auto mt-10 grid max-w-3xl gap-4 text-left sm:grid-cols-2">
      {(
        [
          ["current_streak", "Longest active streak"],
          ["best_streak", "Best streak ever"],
        ] as const
      ).map(([k, title]) => (
        <div key={k} className="rounded-xl border bg-card p-4">
          <h2 className="font-display text-base font-bold">{title}</h2>
          <ol className="mt-3 space-y-1 text-sm">
            {top(k).length === 0 && <li className="text-muted-foreground">No streaks yet — be the first.</li>}
            {top(k).map((r, i) => (
              <li key={r.user_id} className="flex justify-between">
                <span>
                  <span className="mr-2 font-mono text-muted-foreground">{i + 1}.</span>
                  {flag(r.country)} {r.username}
                </span>
                <span className="font-display font-bold text-primary">{r[k]}</span>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  );
}
function NextPuzzleCountdown() {
  const [left, setLeft] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
      const s = Math.max(0, Math.floor((next - now.getTime()) / 1000));
      const p = (n: number) => String(n).padStart(2, "0");
      setLeft(`${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <p className="mx-auto max-w-3xl text-center font-mono text-sm text-muted-foreground">
      Next puzzle in <span className="font-bold text-foreground">{left ?? "--:--:--"}</span>
      {" · "}
      <Link to="/puzzle/archive" className="font-sans underline hover:text-foreground">
        Past puzzles →
      </Link>
    </p>
  );
}
