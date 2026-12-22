# UTTT+ for CrazyGames

A standalone version of the game to upload to [CrazyGames](https://developer.crazygames.com). It has
the four games, three bots and two players on one screen. It has no login, no Google ads and no
links to utttplus.com, because CrazyGames doesn't allow them.

The rules, bots and sounds come from the website's `src/lib`. Everything else lives here with its own
packages, so nothing in this folder ships with the site.

**Build it:** with [Bun](https://bun.sh), run `bun install`, then `bun run build`. Zip the contents of
`dist/` and upload that. `bun run dev` starts it locally and `bun run test` checks the star rules.

## How it works with CrazyGames

- `src/sdk.ts` is the only file that talks to their [SDK](https://docs.crazygames.com/sdk/intro/).
  The game never waits for it, so it also runs without it.
- Stars are saved in the browser, and to the player's CrazyGames account if **Progress Save** is
  switched on in the submission form.
- An ad is requested only between two games. During Basic Launch CrazyGames always declines, and the
  next game starts straight away.
- Their [frame sizes](https://docs.crazygames.com/requirements/gameplay/) go down to 800×450, with
  text no smaller than 11px. Check both after changing the layout.
