import { createFileRoute, Link } from "@tanstack/react-router";
import { track } from "@/lib/analytics";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { applyMove, MODE_INFO, newGame, type GameState, type Mode, type Move } from "@/lib/game";
import { chooseMove, type Difficulty } from "@/lib/ai";
import { BoardView } from "@/components/GameBoard";
import { GameAdLayout } from "@/components/AdBanner";
import { BotGameDone } from "@/components/BotGameDone";
import { currentStreak, PROGRESS_EVENT, recordBotGame, solvedDays, type BotRecords } from "@/lib/progress";
import { dateKey } from "@/lib/puzzle";
import { boardName, guideDelay, guideText, isNewcomer, LESSON_TURNS, saveGuideSeen, turnsTaken } from "@/lib/guide";
import { cn } from "@/lib/utils";

// Before paint in the browser; the server has nothing to lay out.
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Ultimate Tic-Tac-Toe Plus — Play online & vs computer" },
      { name: "description", content: "Play Tic-Tac-Toe, Ultimate and the wild Plus variants with a friend or against easy, medium and hard computer opponents." },
      { property: "og:title", content: "Ultimate Tic-Tac-Toe Plus" },
      { property: "og:description", content: "Ultimate Tic-Tac-Toe with chaotic + tiles. Play a friend or the computer." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: "https://utttplus.com/og-image.png" },
      { name: "twitter:image", content: "https://utttplus.com/og-image.png" },
      { property: "og:url", content: "https://utttplus.com/" },
    ],
    links: [{ rel: "canonical", href: "https://utttplus.com/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": ["VideoGame", "WebApplication"],
          name: "Ultimate Tic-Tac-Toe Plus (UTTT+)",
          url: "https://utttplus.com/",
          image: "https://utttplus.com/og-image.png",
          description:
            "Play Ultimate Tic-Tac-Toe, Tic-Tac-Toe Plus and Ultimate Plus online or against the computer, with a daily puzzle and rated online games.",
          genre: ["Strategy", "Board game", "Puzzle"],
          gamePlatform: "Web browser",
          applicationCategory: "GameApplication",
          operatingSystem: "Any",
          playMode: ["SinglePlayer", "MultiPlayer"],
          numberOfPlayers: { "@type": "QuantitativeValue", minValue: 1, maxValue: 2 },
          offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
          author: { "@type": "Person", name: "Ian O Flynn" },
        }),
      },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { mode?: Mode } =>
    typeof search["mode"] === "string" && search["mode"] in MODE_INFO ? { mode: search["mode"] as Mode } : {},
  component: Index,
});

type Opponent = "friend" | Difficulty;

function Index() {
  const asked = Route.useSearch().mode;
  const initialMode = asked ?? "ultimate";
  const [mode, setMode] = useState<Mode>(initialMode);
  const [opponent, setOpponent] = useState<Opponent>("medium");
  const [state, setState] = useState<GameState>(() => newGame(initialMode));
  const [thinking, setThinking] = useState(false);
  const [records, setRecords] = useState<BotRecords>({});
  const [puzzle, setPuzzle] = useState({ solvedToday: false, streak: 0 });
  // The guided first game. null until mounted: both layouts are in the page and CSS shows the right one.
  const canGuide = initialMode === "ultimate";
  const [guide, setGuide] = useState<boolean | null>(canGuide ? null : false);
  const cpuTurn = opponent !== "friend" && state.current === "O" && !state.over;

  useBrowserLayoutEffect(() => {
    if (!canGuide) return;
    const first = isNewcomer();
    setGuide(first);
    if (first) setOpponent("easy");
  }, [canGuide]);

  const turns = turnsTaken(state);
  useEffect(() => {
    if (guide && (turns > LESSON_TURNS || state.over)) saveGuideSeen();
  }, [guide, turns, state.over]);

  const startGuide = () => {
    setMode("ultimate");
    setOpponent("easy");
    setState(newGame("ultimate"));
    setGuide(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Keeps the game on the board; someone who skips before playing gets the usual bot.
  const leaveGuide = () => {
    if (!state.over) track("guide_skip", { turns });
    if (!state.lastMove) setOpponent("medium");
    saveGuideSeen();
    setGuide(false);
  };

  const start = (m: Mode = mode, o: Opponent = opponent) => {
    setGuide(false);
    setMode(m);
    setOpponent(o);
    setState(newGame(m));
    track("game_start", { mode: m, type: "offline" });
  };

  const play = (mv: Move) => {
    if (cpuTurn || thinking) return;
    if (guide && !state.lastMove) track("guide_start");
    setState((s) => applyMove(s, mv));
  };

  useEffect(() => {
    if (!cpuTurn) return;
    setThinking(true);
    const t = setTimeout(() => {
      const mv = chooseMove(state, opponent as Difficulty);
      if (mv) setState((s) => (s === state ? applyMove(s, mv) : s));
      setThinking(false);
    }, guide ? guideDelay(state) : 350);
    return () => {
      clearTimeout(t);
      setThinking(false);
    };
  }, [cpuTurn, state, opponent, guide]);

  // Each finished game counts once, whoever made the last move.
  const counted = useRef<GameState | null>(null);
  const result = state.winner === "X" ? "won" : state.winner ? "lost" : "drawn";
  useEffect(() => {
    if (!state.over || counted.current === state) return;
    counted.current = state;
    track("game_complete", {
      mode: state.mode,
      type: "offline",
      opponent,
      ...(opponent !== "friend" && { result }),
      ...(guide && { guided: true }),
    });
    if (opponent !== "friend") setRecords(recordBotGame(state.mode, opponent, result));
  }, [state, opponent, result, guide]);

  // Saved in the browser, so read after mount; again when the player returns to the tab, maybe on a new day.
  useEffect(() => {
    const load = () => setPuzzle({ solvedToday: solvedDays().includes(dateKey()), streak: currentStreak() });
    load();
    window.addEventListener(PROGRESS_EVENT, load);
    document.addEventListener("visibilitychange", load);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, load);
      document.removeEventListener("visibilitychange", load);
    };
  }, []);

  const locked = cpuTurn || thinking;
  const status = state.over
    ? state.winner
      ? opponent !== "friend"
        ? state.winner === "X" ? "You win!" : "Bot wins"
        : `Player ${state.winner} wins!`
      : "It's a draw"
    : cpuTurn
      ? "Bot is thinking…"
      : opponent !== "friend" ? "Your move (X)" : `Player ${state.current} to move`;

  const sub = !state.over && state.ultimate
    ? state.target !== null && state.completed[state.target] === null
      ? `Must play in ${boardName(state.target, state.size)}`
      : "Play on any open board"
    : null;

  const coach = guideText(state);
  // While the rules are new, light up the square just played and the board it leads to.
  const showLink = guide === true && turns <= LESSON_TURNS && !state.over && state.lastMove !== null;

  const more = (
    <>
      <Link to="/online" className="rounded-full border px-4 py-1.5 text-sm text-muted-foreground hover:text-foreground">
        Play online for a rating →
      </Link>{" "}
      <Link to="/puzzle" className="rounded-full border px-4 py-1.5 text-sm text-muted-foreground hover:text-foreground">
        {puzzle.solvedToday
          ? "Today's puzzle: solved"
          : puzzle.streak
            ? `Keep your ${puzzle.streak}-day puzzle streak →`
            : "Today's puzzle →"}
      </Link>
    </>
  );

  return (
    <main className="min-h-screen px-4 py-4 font-sans sm:py-8">
      <GameAdLayout>
      <div className="mx-auto max-w-5xl">
        <header className="text-center">
          <p className="hidden font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground sm:block">X · O · +</p>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:mt-2 sm:text-5xl">
            Ultimate Tic-Tac-Toe <span className="text-player-plus">Plus</span>
          </h1>
          <p className="mx-auto mt-3 hidden max-w-xl text-sm text-muted-foreground sm:block">
            Nine tic-tac-toe boards in one, where every move decides where your opponent plays next. Free to play against the computer,
            a friend or online, with a new puzzle every day.
          </p>
        </header>

        {guide !== false && (
          <section
            aria-label="Guided first game"
            className={cn(
              "mx-auto mt-3 min-h-[7.5rem] max-w-xl rounded-xl border border-primary/50 bg-card px-4 py-3 sm:mt-6 sm:min-h-0",
              guide === null && "hidden newcomer:block",
            )}
          >
            <button
              type="button"
              onClick={leaveGuide}
              className="float-right -mr-2 -mt-1.5 ml-1 px-2 py-2 text-sm text-muted-foreground underline hover:text-foreground"
            >
              {state.over ? "All modes" : "Skip"}
            </button>
            <div aria-live="polite">
              <p className="font-display text-lg font-bold leading-snug">{coach.title}</p>
              <p className="mt-1 text-sm">{coach.body}</p>
            </div>
          </section>
        )}

        {guide !== true && (
        <div className={cn(guide === null && "newcomer:hidden")}>
        <section className="mt-3 grid grid-cols-2 gap-2 rounded-xl border bg-card p-3 sm:mt-8 sm:gap-3 sm:p-4 sm:grid-cols-[1fr_1fr_auto]">
          <label className="col-span-2 grid gap-1 text-sm sm:col-span-1">
            <span className="font-mono text-xs uppercase text-muted-foreground max-sm:sr-only">Mode</span>
            <select value={mode} onChange={(e) => start(e.target.value as Mode)} className="w-full min-w-0 text-base sm:text-sm rounded-md border bg-background p-2">
              {(Object.keys(MODE_INFO) as Mode[]).map((m) => <option key={m} value={m}>{MODE_INFO[m].name}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-mono text-xs uppercase text-muted-foreground max-sm:sr-only">Opponent</span>
            <select value={opponent} onChange={(e) => { setOpponent(e.target.value as Opponent); setState(newGame(mode)); }} className="w-full min-w-0 text-base sm:text-sm rounded-md border bg-background p-2">
              <option value="friend">Pass and Play</option>
              <option value="easy">Bot · Easy</option>
              <option value="medium">Bot · Medium</option>
              <option value="hard">Bot · Hard</option>
            </select>
          </label>
          <button type="button" onClick={() => start()} className="self-end rounded-md bg-primary px-5 py-2 font-bold text-primary-foreground hover:bg-primary/90">
            New game
          </button>
        </section>

        <div className="mt-3 text-center sm:mt-4" aria-live="polite">
          <p className="font-display text-xl font-bold">{status}</p>
          {sub && <p className="text-sm text-muted-foreground sm:mt-1">{sub}</p>}
          <p className="mt-3 hidden sm:block">{more}</p>
        </div>
        </div>
        )}

        <BoardView
          state={state}
          locked={locked}
          onPlay={play}
          hintBoard={showLink ? state.target : null}
          hintCell={showLink ? state.lastMove : null}
        />

        {state.over && opponent !== "friend" ? (
          <BotGameDone
            mode={state.mode}
            level={opponent}
            result={result}
            records={records}
            puzzle={puzzle}
            onPlay={start}
          />
        ) : (
          <p className="mt-5 flex flex-wrap justify-center gap-2 sm:hidden">{more}</p>
        )}
        <section className="mx-auto mt-8 max-w-2xl rounded-xl border bg-card p-5 text-sm leading-relaxed text-muted-foreground">
          <h2 className="mb-2 font-display text-base font-bold text-foreground">How to play · {MODE_INFO[mode].name}</h2>
          {MODE_INFO[mode].rules}
          {state.ultimate && !guide && (
            <button type="button" onClick={startGuide} className="mt-3 block font-bold text-foreground underline">
              Show me in an easy game
            </button>
          )}
        </section>

        <section className="mx-auto mt-6 max-w-2xl space-y-3 text-sm leading-relaxed text-muted-foreground">
          <h2 className="font-display text-base font-bold text-foreground">What is Ultimate Tic-Tac-Toe?</h2>
          <p>
            Ultimate Tic-Tac-Toe is nine tic-tac-toe boards inside one big board. Win a small board to claim its square on the big board,
            and win three in a row on the big board to win the game. The twist: the cell you play in decides which small board your
            opponent must play in next, so every move is also a choice about where to send them.
          </p>
          <p>
            UTTT+ adds the Plus modes, played on 4×4 boards, where any move can turn into a + that counts for both players. Play the
            computer on three levels, pass and play with a friend, or play online for a rating. New here? Read{" "}
            <Link to="/how-to-play" className="underline hover:text-foreground">how to play</Link>, then the{" "}
            <Link to="/strategy" className="underline hover:text-foreground">strategy guide</Link>, or browse{" "}
            <Link to="/learn" className="underline hover:text-foreground">all guides</Link>.
          </p>
        </section>
      </div>
      </GameAdLayout>
    </main>
  );
}
