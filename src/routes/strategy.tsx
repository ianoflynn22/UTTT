import { createFileRoute, Link } from "@tanstack/react-router";
import { GuidePage } from "@/components/GuidePage";
import { guideHead } from "@/lib/guide-head";

const TITLE = "Ultimate Tic-Tac-Toe Strategy Guide — UTTT+";
const DESC =
  "How to get better at Ultimate Tic-Tac-Toe: thinking about where you send your opponent, avoiding free moves, controlling the centre, and setting up forced wins.";

export const Route = createFileRoute("/strategy")({
  staticData: { sitemap: true },
  head: () =>
    guideHead("/strategy", TITLE, DESC, [
      {
        "@type": "Article",
        headline: "Ultimate Tic-Tac-Toe Strategy Guide",
        url: "https://utttplus.com/strategy",
        author: { "@type": "Person", name: "Ian O Flynn" },
      },
    ]),
  component: Strategy,
});

function Strategy() {
  return (
    <GuidePage
      title="Ultimate Tic-Tac-Toe strategy guide"
      intro={
        <>
          Once you know the{" "}
          <Link to="/how-to-play" className="underline">
            rules
          </Link>
          , Ultimate Tic-Tac-Toe stops being about the board you are playing in and starts being
          about the board you send your opponent to. This guide goes from the first idea every new
          player needs to the plans strong players use to force a win.
        </>
      }
    >
      <h2>1. Every move is a send</h2>
      <p>
        The most important habit is to read each move twice. First as a move on the small board you
        are in, then as an instruction to your opponent: "play over there next". Most beginner
        losses come from a good-looking local move that sends the opponent to a board where they can
        immediately win.
      </p>
      <p>A quick check before you play:</p>
      <ul>
        <li>Which board does this cell send them to?</li>
        <li>Can they win that board, or block a win of mine there, in one move?</li>
        <li>Which board will their reply send me to?</li>
      </ul>
      <p>
        That third question is where real planning starts, and it is what separates medium players
        from strong ones.
      </p>

      <h2>2. Free moves are expensive</h2>
      <p>
        When you send your opponent to a board that is already won or full, they get to play
        anywhere. A free move lets them pick the most useful square on the whole board, which is
        often worth more than a small board itself. Late in the game, when many boards are finished,
        avoiding free moves becomes the main fight. Before you win a small board, check whether
        finishing it will turn some of your future sends into free moves for your opponent.
      </p>

      <h2>3. The centre, and why not to rush it</h2>
      <p>
        The centre board is part of four lines on the big board (a row, a column and both
        diagonals), more than any other. The centre cell of each small board is also strong locally.
        But every centre cell you take sends your opponent to the centre board. If you play centre
        cells early, you hand your opponent lots of moves in the most important board.
      </p>
      <p>
        A common opening idea for X is to start in the centre board and then play cells that keep
        sending O to the edges and corners, where their moves matter less.
      </p>

      <h2>4. Think in big-board lines</h2>
      <p>
        Winning small boards at random does not win games. Decide which line on the big board you
        are aiming for (for example, the left column) and put your effort into those three boards. A
        small board that is not on any of your possible lines is worth little to you, but it may
        still be worth a lot to your opponent, so watch theirs too.
      </p>

      <h2>5. Sacrifice a board to gain tempo</h2>
      <p>
        Sometimes the best move lets your opponent win a small board. If that board is not on a
        useful line for them, and their winning move sends you somewhere strong, you come out ahead.
        Giving up a corner board to win the centre is a classic trade.
      </p>

      <h2>6. Set up a forced win</h2>
      <p>
        Most wins at a good level come from a sequence of forcing moves. The pattern looks like
        this:
      </p>
      <ol>
        <li>
          Build two in a row in two or three different small boards that sit on one of your
          big-board lines.
        </li>
        <li>Arrange it so the cells that would complete those boards point at each other.</li>
        <li>
          Each time you threaten, your opponent must block, and their block sends you on to the next
          board you need.
        </li>
      </ol>
      <p>
        The <Link to="/puzzle">daily puzzle</Link> is built around exactly this: each puzzle has a
        winning line of five or more moves against a computer defender that blocks your threats.
      </p>

      <h2>7. Endgame: count the open boards</h2>
      <p>
        When only a few small boards are left, write down (or picture) which boards are still open
        and which cells point to them. Often you can work out the whole rest of the game. Try to
        make your opponent be the one who has to send you to a finished board, giving you the free
        move.
      </p>

      <h2>Strategy in the Plus modes</h2>
      <p>
        In <Link to="/tic-tac-toe-plus">Tic-Tac-Toe Plus</Link> and{" "}
        <Link to="/ultimate-tic-tac-toe-plus">Ultimate Plus</Link>, any move has a 1 in 6 chance of
        becoming a + that counts for both players. That changes a few things:
      </p>
      <ul>
        <li>
          Lines that share cells with your opponent's lines are risky, because a + in a shared cell
          helps both of you.
        </li>
        <li>
          A line of three with one open cell is a threat for both players if a + could land there,
          so block early.
        </li>
        <li>
          On the 4×4 boards you need four in a row. The inner 2×2 squares and the corners are each
          part of three lines, so they matter most.
        </li>
        <li>
          Each board can hold at most three + symbols. Once a board has three, it plays like a
          normal board again.
        </li>
        <li>
          In Ultimate Plus a won board can itself turn into a + on the big board, so a board you win
          can end up helping your opponent's line too.
        </li>
      </ul>

      <h2>How to practise</h2>
      <ul>
        <li>Play the computer on medium until you win most games, then move to hard.</li>
        <li>Do the daily puzzle every day. It trains you to look for forcing sequences.</li>
        <li>
          Play rated games online. Your rating for each mode shows whether your changes are working.
        </li>
      </ul>
    </GuidePage>
  );
}
