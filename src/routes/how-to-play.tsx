import { createFileRoute, Link } from "@tanstack/react-router";
import { GuidePage } from "@/components/GuidePage";
import { guideHead } from "@/lib/guide-head";

const TITLE = "How to Play Ultimate Tic-Tac-Toe (and the Plus variant) — UTTT+";
const DESC =
  "The full rules of Ultimate Tic-Tac-Toe, Tic-Tac-Toe Plus and Ultimate Plus, with a worked example of the sending rule, common questions and beginner tips.";

const FAQ: { q: string; a: string }[] = [
  {
    q: "What happens if I'm sent to a board that is already won or full?",
    a: "You get a free move: you can play in any small board that is still open. This is why sending your opponent to a finished board is usually a mistake.",
  },
  {
    q: "Can a game of Ultimate Tic-Tac-Toe end in a draw?",
    a: "Yes. A small board that fills up with no winner counts for nobody. If every small board is finished and nobody has three in a row on the big board, the game is a draw.",
  },
  {
    q: "Who goes first, and is that an advantage?",
    a: "X always moves first and can play anywhere. Going first is a small advantage, which is why the computer opponent lets you play X.",
  },
  {
    q: "What is the + symbol?",
    a: "In the Plus modes, each move has a 1 in 6 chance of turning into a + instead of your X or O. A + counts for both players, so it can complete a line for either side.",
  },
  {
    q: "How many + symbols can appear?",
    a: "At most three on any one board. In Ultimate Plus each small board has its own limit of three, and the big board has a separate limit of three.",
  },
  {
    q: "Do I need an account to play?",
    a: "No. You can play the computer or a friend on the same device without signing up. An account is only needed for rated online games, friends and puzzle streaks.",
  },
];

export const Route = createFileRoute("/how-to-play")({
  staticData: { sitemap: true },
  head: () =>
    guideHead("/how-to-play", TITLE, DESC, [
      {
        "@type": "Article",
        headline: "How to Play Ultimate Tic-Tac-Toe",
        url: "https://utttplus.com/how-to-play",
        author: { "@type": "Person", name: "Ian O Flynn" },
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQ.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ]),
  component: HowToPlay,
});

function HowToPlay() {
  return (
    <GuidePage
      title="How to play Ultimate Tic-Tac-Toe"
      intro={
        <>
          Ultimate Tic-Tac-Toe is nine games of tic-tac-toe inside one big board. You learn the
          rules in two minutes, but it plays more like a small game of chess than the game you
          played at school. UTTT+ also has{" "}
          <span className="font-semibold text-player-plus">Plus</span> modes, where some moves turn
          into a wild + that counts for both players.
        </>
      }
    >
      <h2>The board</h2>
      <p>
        The big board is a 3×3 grid, and each of its nine squares holds its own small 3×3
        tic-tac-toe board. That gives 81 cells in total. You win a small board the normal way, with
        three in a row, and that small board then counts as your mark on the big board.
      </p>

      <h2>The rules, step by step</h2>
      <ol>
        <li>X moves first and can play in any cell of any small board.</li>
        <li>
          <strong>Where you play decides where your opponent plays next.</strong> The cell you pick
          inside a small board points to a small board on the big grid. If you play in the top-right
          cell, your opponent must play somewhere in the top-right small board.
        </li>
        <li>
          Get three in a row on a small board to win it. Its result is then fixed and no more moves
          can be made there.
        </li>
        <li>
          If a small board fills up with nobody winning, it is a draw and counts for neither player.
        </li>
        <li>
          If you are sent to a small board that is already won or full, you get a{" "}
          <strong>free move</strong> and can play in any open board.
        </li>
        <li>
          Win three small boards in a row, column or diagonal on the big board to win the game.
        </li>
        <li>
          If every small board is finished and nobody has a line on the big board, the game is a
          draw.
        </li>
      </ol>

      <h2>A worked example</h2>
      <p>
        Say X opens in the centre board and picks its bottom-left cell. O must now play in the
        bottom-left board. O picks the centre cell of that board, so X is sent back to the centre
        board. X picks the top cell there, which sends O to the top-middle board, and so on.
      </p>
      <p>
        Every move is two decisions at once: a move on the small board you are in, and a destination
        for your opponent. A move that looks good locally can be a bad move if it sends your
        opponent somewhere they can win a board. The game shows which board you must play in, and
        highlights it, so you never need to track this in your head.
      </p>

      <h2>The four modes on UTTT+</h2>
      <h3>Tic-Tac-Toe</h3>
      <p>
        The classic 3×3 game. Three in a row wins. It is here as a warm-up and for younger players.
      </p>
      <h3>Tic-Tac-Toe Plus</h3>
      <p>
        A single 4×4 board where you need four in a row. Each move has a 1 in 6 chance of becoming a
        +, which counts for both players. There can be at most three + symbols.{" "}
        <Link to="/tic-tac-toe-plus">Read the Tic-Tac-Toe Plus guide</Link>.
      </p>
      <h3>Ultimate Tic-Tac-Toe</h3>
      <p>
        The standard nine-board game described above. This is the mode most people mean by
        "Ultimate". <Link to="/ultimate-tic-tac-toe">Read the Ultimate Tic-Tac-Toe guide</Link>.
      </p>
      <h3>Ultimate Tic-Tac-Toe Plus</h3>
      <p>
        Ultimate on a bigger scale: a 4×4 grid of 4×4 boards, with four in a row needed on both
        levels. Moves can turn into + on the small boards, and a won board can turn into + on the
        big board. <Link to="/ultimate-tic-tac-toe-plus">Read the Ultimate Plus guide</Link>.
      </p>

      <h2>Ways to play</h2>
      <ul>
        <li>
          <strong>Against the computer</strong>, on easy, medium or hard. No account needed.
        </li>
        <li>
          <strong>Pass and play</strong> with a friend on the same phone or computer.
        </li>
        <li>
          <strong>Online</strong> against other players, with a rating for each mode, or by sending
          a friend a challenge link.
        </li>
        <li>
          <strong>The daily puzzle</strong>: a new position every day where you must find a forced
          win against a defender.
        </li>
      </ul>

      <h2>Beginner tips</h2>
      <ul>
        <li>
          Before every move, look at the board you are sending your opponent to, not just the board
          you are playing in.
        </li>
        <li>
          Never send your opponent to a board where they already have two in a row with the third
          cell free.
        </li>
        <li>
          Avoid giving free moves. Sending someone to a finished board lets them play anywhere.
        </li>
        <li>
          The centre board and the centre cells are strong, but don't hand your opponent easy trips
          back to the centre.
        </li>
        <li>
          In Plus modes, a + can finish a line for either player, so check both sides' lines when
          one appears.
        </li>
      </ul>
      <p>
        Ready for more? The <Link to="/strategy">strategy guide</Link> covers openings, tempo and
        how to set up a win.
      </p>

      <h2>Common questions</h2>
      {FAQ.map((f) => (
        <div key={f.q}>
          <h3>{f.q}</h3>
          <p>{f.a}</p>
        </div>
      ))}
    </GuidePage>
  );
}
