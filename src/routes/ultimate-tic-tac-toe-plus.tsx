import { createFileRoute, Link } from "@tanstack/react-router";
import { GuidePage } from "@/components/GuidePage";
import { guideHead } from "@/lib/guide-head";

const TITLE = "Ultimate Tic-Tac-Toe Plus — Rules and Strategy — UTTT+";
const DESC =
  "Ultimate Tic-Tac-Toe Plus: sixteen 4×4 boards in a 4×4 grid, with wild + squares on both levels. The rules, how it differs from Ultimate, and how to play well.";

export const Route = createFileRoute("/ultimate-tic-tac-toe-plus")({
  staticData: { sitemap: true },
  head: () =>
    guideHead("/ultimate-tic-tac-toe-plus", TITLE, DESC, [
      {
        "@type": "Article",
        headline: "Ultimate Tic-Tac-Toe Plus",
        url: "https://utttplus.com/ultimate-tic-tac-toe-plus",
      },
    ]),
  component: Page,
});

function Page() {
  return (
    <GuidePage
      mode="ultimateplus"
      title="Ultimate Tic-Tac-Toe Plus"
      intro={
        <>
          Ultimate Tic-Tac-Toe Plus is the mode this site is named after. It takes the sending rule
          from <Link to="/ultimate-tic-tac-toe">Ultimate Tic-Tac-Toe</Link>, makes everything
          bigger, and adds the wild + from <Link to="/tic-tac-toe-plus">Tic-Tac-Toe Plus</Link> on
          both levels of the board.
        </>
      }
    >
      <h2>The board</h2>
      <p>
        The big board is a 4×4 grid, and each of its 16 squares holds a 4×4 small board. That is 256
        cells in all. You need four in a row to win a small board, and four won boards in a row to
        win the game.
      </p>

      <h2>Rules</h2>
      <ol>
        <li>
          X starts anywhere. After that, the cell you play sends your opponent to the matching small
          board, just like in Ultimate.
        </li>
        <li>
          If you are sent to a board that is already won or full, you may play in any open board.
        </li>
        <li>
          Each move has a 1 in 6 chance of becoming a +, which counts for both players. Each small
          board can hold at most three.
        </li>
        <li>
          When you win a small board, there is also a 1 in 6 chance that it shows as a + on the big
          board, which counts for both players there. The big board can hold at most three of these.
        </li>
        <li>
          Four boards in a row on the big board wins. If every board is finished with no line, it's
          a draw.
        </li>
      </ol>

      <h2>How it plays</h2>
      <p>
        Games take noticeably longer than standard Ultimate and have a different feel. With 16
        boards there is more room to build plans, and the longer lines mean single mistakes are less
        often fatal. The + adds risk at both levels: a cell you were relying on might help your
        opponent, and a board you win might end up as a + that sits in their line as well as yours.
      </p>

      <h2>Tips</h2>
      <ul>
        <li>
          The inner four boards and the corner boards of the big grid are each part of three
          big-board lines, so they are worth fighting for.
        </li>
        <li>
          Plan around lines on the big board that your opponent can't easily share, so a + board
          helps you more than them.
        </li>
        <li>
          Free moves are still very strong. With 16 boards, finished boards pile up quickly in the
          late game.
        </li>
        <li>
          On each small board, aim for two separate threats of three, since one is easy to block.
        </li>
      </ul>
      <p>
        Most ideas from the <Link to="/strategy">strategy guide</Link> carry over directly. Its
        section on the Plus modes has more detail.
      </p>
    </GuidePage>
  );
}
