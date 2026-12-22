import { createFileRoute, Link } from "@tanstack/react-router";
import { guideHead } from "@/lib/guide-head";

const TITLE = "Learn Ultimate Tic-Tac-Toe: Rules, Strategy and Guides — UTTT+";
const DESC =
  "Every UTTT+ guide in one place: the rules of Ultimate Tic-Tac-Toe and the Plus variants, openings, strategy, a glossary and more.";

const GUIDES: { to: string; title: string; blurb: string; group: string }[] = [
  {
    group: "Start here",
    to: "/how-to-play",
    title: "How to play",
    blurb: "The full rules, a worked example and answers to common questions.",
  },
  {
    group: "Start here",
    to: "/ultimate-vs-tic-tac-toe",
    title: "Ultimate vs regular tic-tac-toe",
    blurb: "Why the classic game is always a draw, and what Ultimate changes.",
  },
  {
    group: "Start here",
    to: "/glossary",
    title: "Glossary",
    blurb: "Short definitions of send, free move, fork, tempo and other terms.",
  },
  {
    group: "Get better",
    to: "/openings",
    title: "Openings",
    blurb: "The usual first moves, what they send your opponent, and plans for X and O.",
  },
  {
    group: "Get better",
    to: "/strategy",
    title: "Strategy guide",
    blurb: "Sends, free moves, the centre, sacrifices and forcing sequences.",
  },
  {
    group: "Get better",
    to: "/puzzle",
    title: "Daily puzzle",
    blurb: "Find the forced win in a new position every day.",
  },
  {
    group: "Game modes",
    to: "/ultimate-tic-tac-toe",
    title: "Ultimate Tic-Tac-Toe",
    blurb: "Nine boards in one: the classic nested game.",
  },
  {
    group: "Game modes",
    to: "/tic-tac-toe-plus",
    title: "Tic-Tac-Toe Plus",
    blurb: "A 4×4 board where any move can become a + for both players.",
  },
  {
    group: "Game modes",
    to: "/ultimate-tic-tac-toe-plus",
    title: "Ultimate Tic-Tac-Toe Plus",
    blurb: "Sixteen 4×4 boards, with + squares on both levels.",
  },
];

export const Route = createFileRoute("/learn")({
  staticData: { sitemap: true },
  head: () =>
    guideHead("/learn", TITLE, DESC, [
      {
        "@type": "CollectionPage",
        name: "Learn Ultimate Tic-Tac-Toe",
        url: "https://utttplus.com/learn",
        hasPart: GUIDES.map((g) => ({
          "@type": "WebPage",
          name: g.title,
          url: `https://utttplus.com${g.to}`,
        })),
      },
    ]),
  component: Learn,
});

function Learn() {
  const groups = [...new Set(GUIDES.map((g) => g.group))];
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold">Learn Ultimate Tic-Tac-Toe</h1>
      <p className="mt-3 text-muted-foreground">
        New to the game, or want to start winning more? Pick a guide below. They're short, free and
        written for players of every level.
      </p>
      {groups.map((group) => (
        <section key={group} className="mt-8">
          <h2 className="font-display text-xl font-semibold">{group}</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {GUIDES.filter((g) => g.group === group).map((g) => (
              <Link
                key={g.to}
                to={g.to}
                className="rounded-lg border bg-card p-4 transition-colors hover:border-primary"
              >
                <h3 className="font-semibold">{g.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{g.blurb}</p>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
