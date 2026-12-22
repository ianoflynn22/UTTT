import { createFileRoute, Link } from "@tanstack/react-router";
import { GuidePage } from "@/components/GuidePage";
import { guideHead } from "@/lib/guide-head";

const TITLE = "Ultimate Tic-Tac-Toe Glossary: Terms Explained — UTTT+";
const DESC =
  "Plain-English definitions of the words players use in Ultimate Tic-Tac-Toe and the Plus variants: send, free move, big board, local board, tempo and more.";

const TERMS: { term: string; def: string }[] = [
  {
    term: "Big board",
    def: "The outer grid. Each of its squares is a whole small board. Three in a row here (four in the Plus modes) wins the game. Also called the global or meta board.",
  },
  {
    term: "Small board",
    def: "One of the tic-tac-toe boards inside the big board. Also called a local board or sub-board.",
  },
  { term: "Cell", def: "A single square inside a small board, where you place your mark." },
  {
    term: "Send",
    def: "The rule that the cell you play decides which small board your opponent plays in next. Every move is also a send.",
  },
  {
    term: "Target board",
    def: "The small board you have been sent to and must play in. UTTT+ highlights it for you.",
  },
  {
    term: "Free move",
    def: "When you are sent to a board that is already won or full, you can play in any open board. Free moves are very valuable.",
  },
  {
    term: "Won board",
    def: "A small board where someone has made a line. It is closed and counts as that player's mark on the big board.",
  },
  {
    term: "Dead board",
    def: "A small board that filled up with no winner. It counts for nobody and can't be played in.",
  },
  {
    term: "Threat",
    def: "Two in a row with the third cell open, on a small board or on the big board.",
  },
  {
    term: "Fork",
    def: "A position with two threats at once. Your opponent can only block one of them.",
  },
  {
    term: "Tempo",
    def: "Having the initiative. A player with tempo makes threats and the other player has to keep answering them.",
  },
  {
    term: "Forcing sequence",
    def: "A series of threats where every reply is forced, often ending in a win. The daily puzzle asks you to find one.",
  },
  {
    term: "Sacrifice",
    def: "Letting your opponent win a small board on purpose, to gain something more important, such as a strong send.",
  },
  {
    term: "+ (plus)",
    def: "In the Plus modes, a move has a 1 in 6 chance of becoming a +, which counts for both players. Each board can hold at most three.",
  },
  {
    term: "Plus board",
    def: "In Ultimate Plus, a won small board that shows as a + on the big board, so it counts for both players there.",
  },
  { term: "Pass and play", def: "Two people taking turns on the same device." },
  {
    term: "Rating",
    def: "A number that goes up when you win rated online games and down when you lose. UTTT+ keeps a separate rating for each mode.",
  },
];

export const Route = createFileRoute("/glossary")({
  staticData: { sitemap: true },
  head: () =>
    guideHead("/glossary", TITLE, DESC, [
      {
        "@type": "DefinedTermSet",
        name: "Ultimate Tic-Tac-Toe glossary",
        url: "https://utttplus.com/glossary",
        hasDefinedTerm: TERMS.map((t) => ({
          "@type": "DefinedTerm",
          name: t.term,
          description: t.def,
        })),
      },
    ]),
  component: Glossary,
});

function Glossary() {
  return (
    <GuidePage
      title="Ultimate Tic-Tac-Toe glossary"
      intro={
        <>
          Short definitions of the words used in our guides and by Ultimate Tic-Tac-Toe players. For
          the full rules, see <Link to="/how-to-play">how to play</Link>.
        </>
      }
    >
      <dl className="space-y-4">
        {TERMS.map((t) => (
          <div key={t.term}>
            <dt className="font-semibold text-foreground">{t.term}</dt>
            <dd className="mt-1">{t.def}</dd>
          </div>
        ))}
      </dl>
    </GuidePage>
  );
}
