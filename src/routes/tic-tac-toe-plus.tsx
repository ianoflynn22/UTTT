import { createFileRoute, Link } from "@tanstack/react-router";
import { GuidePage } from "@/components/GuidePage";
import { guideHead } from "@/lib/guide-head";

const TITLE = "Tic-Tac-Toe Plus — 4×4 Tic-Tac-Toe with Wild Squares — UTTT+";
const DESC =
  "Tic-Tac-Toe Plus is played on a 4×4 board where any move can turn into a + that counts for both players. Rules, tips and free play.";

export const Route = createFileRoute("/tic-tac-toe-plus")({
  staticData: { sitemap: true },
  head: () =>
    guideHead("/tic-tac-toe-plus", TITLE, DESC, [
      {
        "@type": "Article",
        headline: "Tic-Tac-Toe Plus",
        url: "https://utttplus.com/tic-tac-toe-plus",
      },
    ]),
  component: Page,
});

function Page() {
  return (
    <GuidePage
      mode="tttplus"
      title="Tic-Tac-Toe Plus"
      intro="Tic-Tac-Toe Plus is the single-board version of the Plus twist: a bigger board, a longer line to make, and a bit of chaos that keeps every game different."
    >
      <h2>Rules</h2>
      <ol>
        <li>The board is 4×4, so there are 16 cells.</li>
        <li>X goes first, then players take turns placing their mark.</li>
        <li>
          You need <strong>four in a row</strong>, across, down or on one of the two long diagonals.
        </li>
        <li>
          Each time a mark is placed, there is a 1 in 6 chance it becomes a <strong>+</strong>{" "}
          instead.
        </li>
        <li>A + counts as both X and O, so it can complete a line for either player.</li>
        <li>There can be at most three + symbols on the board.</li>
        <li>If all 16 cells fill with no line of four, the game is a draw.</li>
      </ol>

      <h2>Why the + matters</h2>
      <p>
        On a normal 4×4 board, careful players can block each other forever, and most games end in a
        draw. The + breaks that. A + in the middle of your line is as good as your own mark, but
        your opponent can use it too. You have to think about which lines a + would help and who
        would benefit more.
      </p>
      <p>
        You can't choose when a + appears, but you can choose your shape. Lines that don't share
        cells with your opponent's lines are safer, because a + there only helps you.
      </p>

      <h2>Tips</h2>
      <ul>
        <li>
          Take the inner four squares and the corners early. Each is part of three lines, while the
          other edge squares are part of only two.
        </li>
        <li>
          Block a line of three as soon as you see it, even if the last cell looks hard to reach.
        </li>
        <li>
          Once three + symbols are on the board, no more can appear, so the rest of the game is pure
          strategy.
        </li>
        <li>Count lines, not marks. Two separate threats of three are usually enough to win.</li>
      </ul>

      <h2>Where to go next</h2>
      <p>
        Tic-Tac-Toe Plus is a good way to get used to the + before trying{" "}
        <Link to="/ultimate-tic-tac-toe-plus">Ultimate Tic-Tac-Toe Plus</Link>, which uses the same
        rules on every small board. For the full list of modes, see{" "}
        <Link to="/how-to-play">how to play</Link>.
      </p>
    </GuidePage>
  );
}
