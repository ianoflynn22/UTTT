import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { track } from "@/lib/analytics";
import type { Move } from "@/lib/game";
import { ARCHIVE_START, dailyPuzzle, dateKey } from "@/lib/puzzle";
import { BoardView } from "@/components/GameBoard";
import { shiftDay } from "@/lib/progress";

const POS = [
  "top-left",
  "top",
  "top-right",
  "left",
  "centre",
  "right",
  "bottom-left",
  "bottom",
  "bottom-right",
];

/** "the centre board, top-left square" — plain-English name for a move on the 3×3 Ultimate board. */
function moveName(m: Move) {
  return `${POS[m.b]} board, ${POS[m.c]} square`;
}

function longDate(key: string) {
  return new Date(`${key}T12:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export const Route = createFileRoute("/puzzle_/$date")({
  staticData: { sitemap: false }, // for sharing, not search: the days are too alike (see robots below)
  loader: ({ params }) => {
    const { date } = params;
    const today = dateKey();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < ARCHIVE_START || date > today) throw notFound();
    return { date, today, isToday: date === today };
  },
  head: ({ params }) => {
    const date = params.date;
    const url = `https://utttplus.com/puzzle/${date}`;
    const title = `Ultimate Tic-Tac-Toe Puzzle, ${longDate(date)} — UTTT+`;
    let desc = `The UTTT+ daily Ultimate Tic-Tac-Toe puzzle for ${longDate(date)}. Can you beat the computer defender?`;
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const p = dailyPuzzle(date);
      desc = `${p.start.current} to move and win in ${p.attackerMoves} moves. The UTTT+ daily Ultimate Tic-Tac-Toe puzzle for ${longDate(date)}: can you find the win?`;
    }
    return {
      meta: [
        { title },
        // Near-identical pages by the dozen look like thin content to Google. Links still work.
        { name: "robots", content: "noindex, follow" },
        { name: "description", content: desc },
        { property: "og:title", content: `UTTT+ Daily Puzzle, ${longDate(date)}` },
        { property: "og:description", content: desc },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { property: "og:image", content: "https://utttplus.com/og-image.png" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: "https://utttplus.com/og-image.png" },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: PuzzleDayPage,
});

function ShareLink({ date, moves }: { date: string; moves: number }) {
  const [copied, setCopied] = useState(false);
  const url = `https://utttplus.com/puzzle/${date}`;
  const text = `Can you win this Ultimate Tic-Tac-Toe puzzle in ${moves} moves?`;
  const share = async () => {
    if (typeof navigator.share === "function" && window.matchMedia?.("(pointer: coarse)").matches) {
      try {
        await navigator.share({ text, url });
        track("puzzle_link_share", { day: date, method: "share_sheet" });
        return;
      } catch (e) {
        if ((e as Error)?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      track("puzzle_link_share", { day: date, method: "copy" });
    } catch {
      /* clipboard blocked: nothing else to do */
    }
  };
  return (
    <button type="button" onClick={share} className="rounded-md border px-4 py-2">
      {copied ? "Link copied!" : "Challenge a friend"}
    </button>
  );
}

function PuzzleDayPage() {
  const { date, today, isToday } = Route.useLoaderData();
  const puzzle = useMemo(() => dailyPuzzle(date), [date]);
  const s = puzzle.start;
  const attacker = s.current;
  const defender = attacker === "X" ? "O" : "X";
  const won = (p: string) => s.completed.filter((c) => c === p).length;
  const drawn = s.completed.filter((c) => c === "D").length;
  const played = s.boards.flat().filter((c) => c !== null).length;
  const prev = shiftDay(date, -1);
  const next = shiftDay(date, 1);
  const attackerLine = puzzle.line.filter((_, i) => i % 2 === 0);

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">
        Daily puzzle
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold">
        Ultimate Tic-Tac-Toe puzzle: {longDate(date)}
      </h1>
      <p className="mt-3 text-muted-foreground">
        <strong className="text-foreground">
          {attacker} to move and win in {puzzle.attackerMoves} moves.
        </strong>{" "}
        The computer plays {defender} and always blocks the most dangerous threat it can see, so you
        need a forcing line: every move has to make a threat that {defender} must answer, until{" "}
        {defender} runs out of answers.
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          to="/puzzle"
          search={isToday ? {} : { date }}
          className="rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground"
        >
          {isToday ? "Play today's puzzle" : "Play this puzzle"}
        </Link>
        <ShareLink date={date} moves={puzzle.attackerMoves} />
        <Link to="/puzzle/archive" className="rounded-md border px-4 py-2">
          All past puzzles
        </Link>
      </div>

      <BoardView state={s} locked onPlay={() => {}} />

      <section className="mx-auto mt-8 max-w-2xl space-y-3 text-sm leading-relaxed text-muted-foreground">
        <h2 className="font-display text-xl font-semibold text-foreground">The position</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>{played} marks have been played so far.</li>
          <li>
            X has won {won("X")} small {won("X") === 1 ? "board" : "boards"}, O has won {won("O")}
            {drawn ? `, and ${drawn} ${drawn === 1 ? "board is" : "boards are"} drawn` : ""}.
          </li>
          <li>
            {s.target !== null && s.completed[s.target] === null
              ? `${attacker} must play in the ${POS[s.target]} board.`
              : `${attacker} has a free move and can play in any open board.`}
          </li>
        </ul>
        <p>
          New to puzzles like this? The{" "}
          <Link to="/strategy" className="underline hover:text-foreground">
            strategy guide
          </Link>{" "}
          explains forcing sequences, and the{" "}
          <Link to="/glossary" className="underline hover:text-foreground">
            glossary
          </Link>{" "}
          covers terms like "send" and "free move".
        </p>

        {!isToday && attackerLine.length > 0 && (
          <>
            <h2 className="pt-4 font-display text-xl font-semibold text-foreground">Solution</h2>
            <details className="rounded-lg border bg-card p-4">
              <summary className="cursor-pointer font-medium text-foreground">
                Show the winning line (spoiler)
              </summary>
              <p className="mt-3">
                This is the line found when the puzzle was made. Other wins may exist.
              </p>
              <ol className="mt-2 list-decimal space-y-1 pl-5">
                {puzzle.line.map((m, i) => (
                  <li key={i}>
                    {i % 2 === 0 ? attacker : defender} plays the {moveName(m)}.
                  </li>
                ))}
              </ol>
            </details>
          </>
        )}
      </section>

      <nav className="mt-10 flex justify-between border-t pt-4 text-sm">
        {prev >= ARCHIVE_START ? (
          <Link
            to="/puzzle/$date"
            params={{ date: prev }}
            className="text-muted-foreground hover:text-foreground"
          >
            ← {longDate(prev)}
          </Link>
        ) : (
          <span />
        )}
        {next <= today ? (
          <Link
            to="/puzzle/$date"
            params={{ date: next }}
            className="text-muted-foreground hover:text-foreground"
          >
            {longDate(next)} →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </main>
  );
}
