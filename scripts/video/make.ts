// Makes one video. Usage:
//   bun make.ts                          tomorrow's video from the weekly schedule
//   bun make.ts --date 2027-01-04        the video for that day
//   bun make.ts --video trap             a particular kind, or a tutorial such as the-rule
//   bun make.ts --out folder --silent    choose the folder; leave out the narration
//   bun make.ts --post                   also send it to Discord and Nextcloud
import { mkdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { toDiscord, toNextcloud } from "./deliver";
import { gameVideo, trapVideo, winVideo } from "./formats";
import { DAILY_FROM, VIDEOS, videoFor } from "./schedule";
import { tutorialVideo } from "./tutorials";

const { values: o } = parseArgs({
  options: {
    date: { type: "string" },
    video: { type: "string" },
    out: { type: "string", default: "out" },
    silent: { type: "boolean", default: false },
    post: { type: "boolean", default: false },
  },
});

const date = o.date || new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
if (!o.date && (!o.video || o.video === "scheduled") && date < DAILY_FROM) {
  console.log(`Nothing to make: the launch batch covers ${date}`);
  process.exit(0);
}
const video = o.video && o.video !== "scheduled" ? o.video : videoFor(date);
if (!VIDEOS.includes(video))
  throw new Error(`Unknown video "${video}". Choose from: ${VIDEOS.join(", ")}`);

mkdirSync(o.out, { recursive: true });
const file = join(o.out, `${date}-${video}.mp4`);
const post =
  video === "trap"
    ? await trapVideo(date, file, !o.silent)
    : video === "game"
      ? await gameVideo(date, file, !o.silent)
      : video.startsWith("win-")
        ? await winVideo(Number(video.slice(4)) as 1 | 2 | 3, date, file, !o.silent)
        : await tutorialVideo(video, file, !o.silent);

console.log(
  `${file} (${(statSync(file).size / 1e6).toFixed(1)} MB)\n${post.title}\n${post.caption}`,
);
if (o.post) {
  // Try both even if one fails, then report.
  const results = await Promise.allSettled([toDiscord(file, post, date), toNextcloud(file, post)]);
  const failed = results.flatMap((r) => (r.status === "rejected" ? [r.reason] : []));
  if (failed.length) {
    failed.forEach((e) => console.error(String(e)));
    process.exit(1);
  }
}
process.exit(0);
