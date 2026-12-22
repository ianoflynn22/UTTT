import { createFileRoute, Link } from "@tanstack/react-router";
import { GuidePage } from "@/components/GuidePage";
import { guideHead } from "@/lib/guide-head";

const TITLE = "Ultimate Tic-Tac-Toe Openings: How to Start a Game — UTTT+";
const DESC =
  "The common first moves in Ultimate Tic-Tac-Toe, what each one sends your opponent, and simple plans for the first ten moves as X and as O.";

export const Route = createFileRoute("/openings")({
  staticData: { sitemap: true },
  head: () =>
    guideHead("/openings", TITLE, DESC, [
      {
        "@type": "Article",
        headline: "Ultimate Tic-Tac-Toe Openings",
        url: "https://utttplus.com/openings",
        author: { "@type": "Person", name: "Ian O Flynn" },
      },
    ]),
  component: Openings,
});

function Openings() {
  return (
    <GuidePage
      mode="ultimate"
      title="Ultimate Tic-Tac-Toe openings"
      intro={
        <>
          The first few moves of Ultimate Tic-Tac-Toe decide which boards each player gets to shape.
          This page covers the usual first moves for X, what they hand to O, and simple plans for
          the opening as either player. If you're new to the game, read{" "}
          <Link to="/how-to-play">how to play</Link> first.
        </>
      }
    >
      <h2>How to think about the first move</h2>
      <p>
        X's first move is the only completely free move in the game. It has two parts: the small
        board you play in, and the cell inside it. The cell is the part that matters most early on,
        because it picks the board O must play in next. There are three kinds of cell: the centre,
        the four corners and the four edges. Each one sends O to the matching kind of board.
      </p>

      <h2>Centre board, centre cell</h2>
      <p>
        The most natural opening is the very middle of the whole grid. It takes the strongest cell
        of the strongest board. The cost is that O is sent straight back to the centre board, and
        gets to answer there at once. Many players like it because it is simple and keeps the game
        balanced. Expect O to reply in a corner of the centre board, which sends you to a corner
        board.
      </p>

      <h2>Centre board, corner cell</h2>
      <p>
        Playing a corner cell of the centre board sends O to a corner board, which is the least
        connected type of board on the big grid (three lines, compared with four for the centre).
        You keep the initiative in the middle while O spends a move somewhere less important. This
        is a good default for beginners.
      </p>

      <h2>Centre board, edge cell</h2>
      <p>
        An edge cell sends O to an edge board, which is on only two big-board lines. It is the
        "quietest" send, but an edge cell is also the weakest cell inside the centre board, so you
        give up some local strength in exchange.
      </p>

      <h2>Starting outside the centre board</h2>
      <p>
        You can also open in a corner or edge board and use the cell to send O somewhere
        unimportant. These openings lead to slower games where the centre board is fought over
        later. They are useful for avoiding prepared lines against a regular opponent, but they give
        up the natural first claim on the centre.
      </p>

      <h2>A simple plan for X</h2>
      <ol>
        <li>Open in the centre board, on a corner cell.</li>
        <li>
          For the next few moves, prefer cells that send O to corner and edge boards rather than
          back to the centre.
        </li>
        <li>Build towards one big-board line through the centre, for example a diagonal.</li>
        <li>Avoid winning a small board too early if it would give O free moves later.</li>
      </ol>

      <h2>A simple plan for O</h2>
      <ol>
        <li>
          Your first move is forced into one board. Pick a cell that sends X somewhere unhelpful,
          often an edge board.
        </li>
        <li>
          Look for chances to send X into a board X has already played in, so X's moves pile up in
          one place.
        </li>
        <li>
          Contest the centre board whenever you are sent there, since it is on four big-board lines.
        </li>
        <li>
          Be patient. X has a small edge from moving first, so aim for a long game with chances in
          the middle game.
        </li>
      </ol>

      <h2>Common opening mistakes</h2>
      <ul>
        <li>
          Playing the centre cell every time you can. Each one gives your opponent another move in
          the centre board.
        </li>
        <li>
          Sending your opponent to the same board again and again, letting them build two in a row
          there.
        </li>
        <li>Chasing a quick small-board win that is not on any useful big-board line.</li>
      </ul>

      <h2>Openings in the Plus modes</h2>
      <p>
        In <Link to="/ultimate-tic-tac-toe-plus">Ultimate Tic-Tac-Toe Plus</Link> the big board is
        4×4, so the middle is four boards, not one. Those four inner boards and the four corner
        boards are each on three big-board lines. The same ideas apply: take the strong boards, and
        send your opponent to the edge boards, which are on only two lines.
      </p>
      <p>
        For the middle game and endgame, read the <Link to="/strategy">strategy guide</Link>. Words
        you don't know? Try the <Link to="/glossary">glossary</Link>.
      </p>
    </GuidePage>
  );
}
