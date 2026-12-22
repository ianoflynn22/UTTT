import { createFileRoute, Link } from "@tanstack/react-router";
import { GuidePage } from "@/components/GuidePage";
import { guideHead } from "@/lib/guide-head";

const TITLE = "Ultimate Tic-Tac-Toe — Rules, Tips and Free Online Play — UTTT+";
const DESC =
  "Ultimate Tic-Tac-Toe is nine tic-tac-toe boards in one. Learn where it came from, how the sending rule works and how to play it free online or against the computer.";

export const Route = createFileRoute("/ultimate-tic-tac-toe")({
  staticData: { sitemap: true },
  head: () =>
    guideHead("/ultimate-tic-tac-toe", TITLE, DESC, [
      {
        "@type": "Article",
        headline: "Ultimate Tic-Tac-Toe",
        url: "https://utttplus.com/ultimate-tic-tac-toe",
      },
    ]),
  component: Page,
});

function Page() {
  return (
    <GuidePage
      mode="ultimate"
      title="Ultimate Tic-Tac-Toe"
      intro="Ultimate Tic-Tac-Toe takes a game almost everyone has solved and turns it into one that rewards planning several moves ahead. It is the main mode on UTTT+."
    >
      <h2>What makes it different</h2>
      <p>
        Ordinary tic-tac-toe always ends in a draw between two careful players, because there are so
        few positions. Ultimate Tic-Tac-Toe nests nine small boards inside a big 3×3 board, and adds
        one rule that changes everything: the cell you play in decides which small board your
        opponent must play in next. Suddenly every move has consequences two boards away.
      </p>

      <h2>Rules in short</h2>
      <ul>
        <li>
          X starts anywhere. After that, you must play in the small board that matches the cell your
          opponent just played.
        </li>
        <li>Three in a row on a small board wins that board for you on the big board.</li>
        <li>A full small board with no winner counts for nobody.</li>
        <li>If you are sent to a finished board, you may play in any open board.</li>
        <li>Three won boards in a row on the big board wins the game.</li>
      </ul>
      <p>
        The full rules, with a worked example, are on the <Link to="/how-to-play">how to play</Link>{" "}
        page.
      </p>

      <h2>A short history</h2>
      <p>
        Versions of the nested game have been played on paper for decades, sometimes under names
        like "super tic-tac-toe" or "tic-tac-toe squared". It became widely known in the 2010s
        through puzzle blogs and maths outreach, and later as a test game for game AI, because it is
        simple to code but hard to play perfectly. The rule about free moves on finished boards
        varies between groups; UTTT+ uses the most common version, where you may play in any open
        board.
      </p>

      <h2>Why it is a good strategy game</h2>
      <ul>
        <li>
          <strong>Short games.</strong> A game takes minutes, not hours.
        </li>
        <li>
          <strong>No luck.</strong> In the standard mode, every result comes down to the moves made.
        </li>
        <li>
          <strong>Deep tactics.</strong> Forcing sequences, sacrifices and tempo all matter, much
          like in chess.
        </li>
        <li>
          <strong>Easy to teach.</strong> Anyone who knows tic-tac-toe can learn it in a couple of
          minutes.
        </li>
      </ul>

      <h2>Playing on UTTT+</h2>
      <p>
        You can play Ultimate Tic-Tac-Toe here against a computer opponent on easy, medium or hard,
        with a friend on the same device, or online against other players. Online games are rated,
        with a separate rating for each mode, and the <Link to="/leaderboard">leaderboard</Link>{" "}
        shows the top players. If you want a challenge without an opponent, the{" "}
        <Link to="/puzzle">daily puzzle</Link> gives you a position with a forced win to find.
      </p>
      <p>
        Want to improve? Start with the <Link to="/strategy">strategy guide</Link>. When you're
        comfortable, try <Link to="/ultimate-tic-tac-toe-plus">Ultimate Tic-Tac-Toe Plus</Link> for
        a bigger and less predictable game.
      </p>
    </GuidePage>
  );
}
