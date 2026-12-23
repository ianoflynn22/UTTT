import { createFileRoute, Link } from "@tanstack/react-router";
import { GuidePage } from "@/components/GuidePage";
import { guideHead } from "@/lib/guide-head";

const TITLE = "About UTTT+ — Ultimate Tic-Tac-Toe Plus";
const DESC = "Who makes UTTT+, what you can do on the site, and how to get in touch.";

export const Route = createFileRoute("/about")({
  staticData: { sitemap: true },
  head: () =>
    guideHead("/about", TITLE, DESC, [
      { "@type": "AboutPage", name: "About UTTT+", url: "https://utttplus.com/about" },
    ]),
  component: About,
});

function About() {
  return (
    <GuidePage
      title="About UTTT+"
      intro="UTTT+ is a free site for playing Ultimate Tic-Tac-Toe and its variants, made by Ian O Flynn in Ireland."
    >
      <h2>Why UTTT+ exists</h2>
      <p>
        Ultimate Tic-Tac-Toe is one of the best short strategy games around, but most places to play
        it are bare boards with no opponents, no explanations and no way to improve. UTTT+ started
        as a small hobby project to fix that, and grew a twist of its own: the Plus modes, where
        some moves become a wild + that counts for both players.
      </p>

      <h2>What you can do here</h2>
      <ul>
        <li>
          Play four modes: <Link to="/how-to-play">Tic-Tac-Toe</Link>,{" "}
          <Link to="/tic-tac-toe-plus">Tic-Tac-Toe Plus</Link>,{" "}
          <Link to="/ultimate-tic-tac-toe">Ultimate</Link> and{" "}
          <Link to="/ultimate-tic-tac-toe-plus">Ultimate Plus</Link>.
        </li>
        <li>Play the computer on three levels, or a friend on the same device, with no account.</li>
        <li>Play online for a rating, add friends, and send challenge links.</li>
        <li>
          Solve the <Link to="/puzzle">daily puzzle</Link> and build a streak, or go back through
          the <Link to="/puzzle/archive">puzzle archive</Link>.
        </li>
        <li>
          Check the <Link to="/leaderboard">leaderboard</Link> for each mode.
        </li>
        <li>
          Learn the game with the <Link to="/how-to-play">rules</Link> and the{" "}
          <Link to="/strategy">strategy guide</Link>.
        </li>
      </ul>

      <h2>Fair play</h2>
      <p>
        Every online move is checked by the server against the rules, so games can't be tampered
        with from the browser. Ratings only change after rated matchmaking games. Friendly
        challenges never affect your rating.
      </p>

      <h2>Ads and privacy</h2>
      <p>
        UTTT+ is free to play and is supported by ads. We use Google Analytics to see how the site
        is used. In the EEA, UK and Switzerland it only uses cookies if you agree, and anyone can
        turn it off on the <Link to="/privacy">privacy page</Link>. We never sell your data. The{" "}
        <Link to="/terms">terms</Link> cover the rules for using the site.
      </p>

      <h2>Contact</h2>
      <p>
        Found a bug, have an idea, or want to say hello? Email{" "}
        <a href="mailto:help@utttplus.com">help@utttplus.com</a>.
      </p>
    </GuidePage>
  );
}
