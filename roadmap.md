# Roadmap
- [x] Rebuild game (4 modes) + computer opponents (easy/medium/hard)
- [x] Plus counters (whole board, each small board, overall board)
- [x] Accounts & logins (Google, Apple, email), profile w/ username + country
- [x] Elo ratings per mode (storage) & leaderboard page
- [x] Online matchmaking + live games (queue, realtime board, server-validated moves)
- [x] Elo updates after online games (K=32, applied once per game)
- [x] Friends: add, requests, list
- [x] Challenge friends (waiting game → accept → play)
- [x] Head-to-head record per friend per mode (permanent)
- [x] Phone app (installable PWA: manifest, icons, service worker)
- [x] Elo restyle: body-font numbers + clean W D L order; start rating now 0 (existing reset)
- [x] Match history page (completed games: mode, opponent, result, Elo change)
- [x] AI game analysis (finished game → personalised strategy tips)
- [ ] Analytics — answered in chat; Google Analytics optional on request
- [ ] Publish the site — awaiting your go-ahead (the publish card was declined)
- [ ] Connect utttplus.com (secured by you; DNS records needed) — connect card shown
- [x] Ad banners: footer banner site-wide + side rails beside the board (AdSense-ready; placeholders until the AdSense publisher + slot IDs are added)
- [x] AdSense review fixes: adsbygoogle.js loads site-wide from the root head; slots render nothing until slot IDs are set; custom full-screen ad page removed (AdSense policy risk; use Auto ads vignettes instead)
- [x] Content for AdSense "low value content" rejection (Dec 2026): longer how-to-play with FAQ, strategy guide, a page per mode, About page, homepage intro text; /app set to noindex until the store apps launch
- [x] Learn hub (/learn) in the top menu, openings, glossary and "Ultimate vs regular" guides, VideoGame structured data on the homepage, og-image shrunk from 320 KB to 130 KB
- [x] Daily puzzle page per day (/puzzle/YYYY-MM-DD, in sitemap, with solution spoiler), share result opens the phone share sheet and links to the day page, one consent prompt (Google consent mode via the AdSense message; site cookie banner removed, opt-out on /privacy)
- [ ] AdSense: turn on Google's consent message (Privacy & messaging, EEA/UK), request review, then add slot IDs as GOOGLE_ADSENSE_SLOT_HEADER/FOOTER/SIDE secrets

- [x] Admin stats dashboard (/admin): signups, active players, games by mode — done, verified
- [ ] Add player retention stats to dashboard
- [ ] Publish site (user must press Publish; utttplus.com awaiting DNS)

- [x] Answer: legal pages needed (privacy, terms, cookies)
- [x] SEO review (sitemap added)
- [x] Legal pages + cookie banner
- [x] Username slur filter
- [x] Growth tips for more visitors
- [x] Help email guidance; legal pages use help@utttplus.com
- [x] Shareable challenge link
- [x] How to play page
- [ ] Google Search Console
- [x] Credits update
- [x] Footer links separated by dots; phone menu in header
- [x] Rename same-device option to Pass and Play

- [x] Share link opens a live game lobby; host waits, link goes home if host leaves
- [x] Puzzle: replay controls to step through the winning line after solving
- [x] Puzzle: forced win needing 5+ of your own moves
- [x] Puzzle hint button highlights the board to play in; warns it ends the streak; hinted day never counts
- [x] Delete game option for active friend games
- [x] Friend challenges unrated, matchmaking rated
- [x] Lock game mode buttons while matchmaking search is running
- [x] Daily puzzle: retry to beat your own score (fewer moves) + today's best scores leaderboard
- [x] Rematch anyone, not just friends
- [x] Leaderboard: click a name → see stats + add friend
- [ ] Ad banners on the site — placement + network choice pending user answers

- [x] Puzzle: Share result button (Wordle-style grid + copy)
- [x] Puzzle: result preview visible only on Ian's admin account
- [ ] Batch 2: puzzle archive page, sounds+mute, install button, challenge previews
- [ ] Daily videos (scripts/video) → Discord, then posted
- [x] Match replay stepper (buttons + arrow keys), Elo before→after cards, resignations shown as wins
- [x] Finished game: "Play next match" (straight back into matchmaking) + "Share match" card
- [x] Play Store icon 512 + feature graphic 1024x500 (in Files)

## Tomorrow
- [x] Play Store screenshots (phone frames of game, puzzle, replay) — in Files/play-store
- [ ] Admin retention stats (returning players, games per player)
- [x] Spectate / online dot for friends (accepted friends only, read-only, block-aware)
- [x] Verify friends watching with a real active friend game (Watch button, live board, read-only confirmed)
- [x] Weekly leaderboard
- [x] Reasons to come back: end screens after the daily puzzle (streak, last 7 days, countdown, calendar reminder, past puzzle) and after bot games (record, bots beaten, next bot); signed-out solves saved on sign-in; a tab left open overnight loads the new puzzle
