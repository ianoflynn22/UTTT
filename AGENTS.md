# Agent rules
- Game rules live in src/lib/game.ts as pure functions with injectable rng; UI and AI must not duplicate rule logic (keeps online play/server validation consistent).
- Profiles and per-mode rating rows are created by a database trigger on signup; ratings are read-only to clients and must only be changed server-side (prevents rating tampering).
- Online moves are validated and applied server-side in src/lib/online-api.ts (makeMove) and written with the admin client under a move_seq optimistic lock; clients never write the games table directly.
- Online games persist the full GameState as JSON in games.state; hydrate it with fromJson from src/lib/game.ts, never hand-parse.
- Elo for a finished online game is applied once by the apply_elo_result security-definer SQL function (K=32); matchmaking and challenges run through find_or_create_match / challenge_friend / respond_challenge definer functions.
- A challenge is a games row with status 'waiting'; the security-definer respond_challenge accepts (→ 'active') or deletes it.
- Live board updates use Supabase realtime postgres_changes on public.games with a poll as fallback; challenge/queue listings poll.
- The installable phone app is a PWA: public/manifest.webmanifest, public/sw.js (pass-through) and icons registered in __root.tsx head.


- Consent uses Google consent mode: CONSENT_DEFAULTS_SCRIPT (src/lib/analytics.ts) runs first in <head>, denying ads/analytics storage in the EEA/UK/CH until Google's AdSense consent message (with consent mode for ads + analytics enabled in AdSense) updates it; there is no separate site cookie banner. /privacy has an analytics opt-out. Legal pages share LegalPage layout (GDPR requirement).
- Username filter: public.username_is_blocked + profiles trigger is the gate; src/lib/username-filter.ts mirrors it for friendly UI errors.
- Shared challenge links (/c/$username) go through accept_invite_link (definer: auto-friends) then challenge_friend, so existing challenge rules still apply.
- Native store apps wrap the live site with Capacitor (capacitor.config.json server.url); builds happen locally in Xcode/Android Studio.
- Shared game links: host creates an open lobby (games row 'waiting', player_o NULL) via create_lobby and keeps it alive with lobby_heartbeat; /c/$username finds it with open_lobby (heard from within 10 minutes, since phones suspend the host page while they send the link) and joins with join_lobby, otherwise says the host is away and keeps checking.
- Daily puzzle = beat a deterministic defender (defenderReply in src/lib/puzzle.ts) from a generated position with a known 5+ move winning line; server re-validates the full move list. Hinted days are never saved, so they break streaks.
- Account deletion (src/lib/account.functions.ts) removes the login and personal rows but keeps finished games, anonymising the profile to deleted-user-<id>; profiles has no FK to auth.users so it survives (opponents keep their history).
- Blocking is a friendships row with status blocked (requester = blocker), created via block_user; is_blocked guards requests, invite links and lobbies.
- Matchmaking clients repeat findMatch every 10s while searching; find_or_create_match ignores queue rows older than 75s and friend games.
- A matchmaking game whose opponent stops playing (offline 3 min, or 10 min on one move) can be ended by the other player via endStalledGame: a rated win (state.endedBy = "timeout"), or status abandoned with no rating change if the opponent never moved.
- Pages behind sign-in call rememberNext (src/lib/auth-next.ts) so /auth returns the visitor there.
- Friend games (games.created_by set: challenges, rematches, share links) are unrated; apply_elo_result skips them. Only matchmaking games (created_by NULL) change Elo.
- crazygames/ is a separate build for CrazyGames with its own package.json. It imports only src/lib/{game,ai,sound}.ts, so keep those free of site-only imports (router, Supabase, analytics). It must never contain ads other than the CrazyGames SDK, logins, or links to the site.
- Friend presence uses a visible-tab heartbeat with 90-second expiry; friend_activity and watch_friend_game enforce accepted friendships and both players’ block checks in SQL, without widening games SELECT access. Spectators poll read-only snapshots and cannot make moves.
- Social videos live in scripts/video with their own package.json, so nothing there ships with the site. They import src/lib/game.ts for every move, puzzles are proved by search (positions.ts, `bun test`), and .github/workflows/daily-clip.yml makes and sends one a day.
- On-device progress (puzzle solves, streaks, bot records) is read and written only through src/lib/progress.ts. PuzzleSync (root) sends unsaved solves to the account and pulls the account's solves back; the server still accepts only today's and yesterday's puzzle.
- First-time visitors get a guided Ultimate game on the homepage (src/lib/guide.ts). NEWCOMER_SCRIPT marks them on <html> before paint; use the `newcomer:` Tailwind variant for anything only they should see. The server renders both homepage layouts and CSS picks one until React mounts.
- /puzzle/$date pages are for sharing, not search: they are noindex and left out of sitemap.xml, because dozens of near-identical pages count against the site in AdSense's "low value content" review. /puzzle picks its day in the route loader so the server sends the real position.
