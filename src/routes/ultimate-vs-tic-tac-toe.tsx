import { createFileRoute, Link } from "@tanstack/react-router";
import { GuidePage } from "@/components/GuidePage";
import { guideHead } from "@/lib/guide-head";

const TITLE = "Ultimate Tic-Tac-Toe vs Regular Tic-Tac-Toe: What's the Difference? — UTTT+";
const DESC =
  "Why regular tic-tac-toe always ends in a draw, and how Ultimate Tic-Tac-Toe's nested boards and sending rule turn it into a real strategy game.";

export const Route = createFileRoute("/ultimate-vs-tic-tac-toe")({
  staticData: { sitemap: true },
  head: () =>
    guideHead("/ultimate-vs-tic-tac-toe", TITLE, DESC, [
      {
        "@type": "Article",
        headline: "Ultimate Tic-Tac-Toe vs Regular Tic-Tac-Toe",
        url: "https://utttplus.com/ultimate-vs-tic-tac-toe",
        author: { "@type": "Person", name: "Ian O Flynn" },
      },
    ]),
  component: Page,
});

function Page() {
  return (
    <GuidePage
      mode="ultimate"
      title="Ultimate Tic-Tac-Toe vs regular tic-tac-toe"
      intro="Both games use Xs, Os and three in a row. One is a children's game that always ends in a draw. The other is a strategy game people study. Here is what changes."
    >
      <h2>Why regular tic-tac-toe is "solved"</h2>
      <p>
        Regular tic-tac-toe has only nine cells and a few hundred thousand possible games. That is
        small enough that every position has been worked out. If both players avoid simple mistakes,
        the game is always a draw. Once you learn a handful of patterns (take the centre or a
        corner, block every two in a row, watch for forks), there is nothing left to discover.
        That's why most people stop playing it after childhood.
      </p>

      <h2>What Ultimate adds</h2>
      <p>Ultimate Tic-Tac-Toe keeps the familiar small boards and adds two layers on top:</p>
      <ul>
        <li>
          <strong>Nine boards in one.</strong> There are 81 cells, and winning a small board only
          gets you one square on the big board.
        </li>
        <li>
          <strong>The sending rule.</strong> The cell you play picks the board your opponent must
          play in next. You can't just play the best cell on the board you like. Your choices are
          limited, and every move changes your opponent's choices too.
        </li>
      </ul>
      <p>
        Together these make the number of possible games enormous, far too many to memorise. You
        have to plan, the way you would in chess or Go.
      </p>

      <h2>Side by side</h2>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b text-left text-foreground">
              <th className="py-2 pr-4"></th>
              <th className="py-2 pr-4">Regular</th>
              <th className="py-2">Ultimate</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b">
              <td className="py-2 pr-4 font-semibold text-foreground">Cells</td>
              <td className="py-2 pr-4">9</td>
              <td className="py-2">81</td>
            </tr>
            <tr className="border-b">
              <td className="py-2 pr-4 font-semibold text-foreground">Where you can play</td>
              <td className="py-2 pr-4">Any empty cell</td>
              <td className="py-2">The board you were sent to (or anywhere, if it's finished)</td>
            </tr>
            <tr className="border-b">
              <td className="py-2 pr-4 font-semibold text-foreground">How you win</td>
              <td className="py-2 pr-4">Three marks in a row</td>
              <td className="py-2">Three won boards in a row</td>
            </tr>
            <tr className="border-b">
              <td className="py-2 pr-4 font-semibold text-foreground">Perfect play</td>
              <td className="py-2 pr-4">Always a draw</td>
              <td className="py-2">Far too complex to memorise</td>
            </tr>
            <tr>
              <td className="py-2 pr-4 font-semibold text-foreground">Typical game</td>
              <td className="py-2 pr-4">Seconds</td>
              <td className="py-2">A few minutes</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>What carries over</h2>
      <p>
        Everything you know about regular tic-tac-toe still helps on each small board: centres and
        corners are strong, two in a row must be blocked, and forks win. The new skill is thinking
        about the send. A local move that would be perfect in regular tic-tac-toe can be a mistake
        in Ultimate if it sends your opponent somewhere dangerous.
      </p>

      <h2>And then there's Plus</h2>
      <p>
        UTTT+ goes one step further with the Plus modes: 4×4 boards, four in a row, and random +
        squares that count for both players. Try{" "}
        <Link to="/tic-tac-toe-plus">Tic-Tac-Toe Plus</Link> on a single board, or the full{" "}
        <Link to="/ultimate-tic-tac-toe-plus">Ultimate Tic-Tac-Toe Plus</Link>.
      </p>
      <p>
        Ready to start? Read <Link to="/how-to-play">how to play</Link>, then the{" "}
        <Link to="/openings">openings guide</Link>.
      </p>
    </GuidePage>
  );
}
