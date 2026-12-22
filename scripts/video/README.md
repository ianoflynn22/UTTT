# UTTT+ videos

Makes one vertical video a day and sends it to Discord, ready to post.

| Day | Video |
| --- | --- |
| Monday | `win-1`: one move wins the game |
| Tuesday, Thursday | `trap`: every move but one loses |
| Wednesday | `win-2`: forced win in 2 |
| Friday | `win-3`: forced win in 3 |
| Saturday | `game`: a full game, sped up |
| Sunday | the next tutorial (the first three went out at launch) |

**Make one yourself:** on GitHub, open Actions > Daily video > Run workflow and pick a video.
On a computer with [Bun](https://bun.sh) and ffmpeg: `bun install`, then
`bun make.ts --video trap --date 2027-01-05`. The file lands in `out/`.

**Where they go** is set by repository secrets. Leave one out to turn that destination off.

- `DISCORD_WEBHOOK_URL`
- `NEXTCLOUD_URL` (such as `https://cloud.example.com`), `NEXTCLOUD_USER` and
  `NEXTCLOUD_APP_PASSWORD` (Nextcloud > Settings > Security > create an app password). Videos and
  captions go into a folder called "UTTT videos".

**Files:** `positions.ts` finds and proves the puzzles, `formats.ts` scripts the daily videos,
`tutorials.ts` scripts the tutorials, `story.ts` plays out the full games in them, `schedule.ts` picks the day's video, `draw.ts` draws frames,
`reel.ts` records them, `sound.ts` and `voice.ts` make the audio.
