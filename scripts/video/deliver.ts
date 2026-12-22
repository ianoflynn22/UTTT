// Sends a finished video to Discord and, if set up, to Nextcloud. Each is skipped when its
// settings are missing, so running this on your own computer never posts by accident.
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import type { Post } from "./formats";

export async function toDiscord(file: string, post: Post, date: string) {
  const url = process.env["DISCORD_WEBHOOK_URL"];
  if (!url) return console.log("Discord: skipped (DISCORD_WEBHOOK_URL is not set)");
  const day = new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
  const form = new FormData();
  form.set(
    "payload_json",
    JSON.stringify({
      content: `**${post.title}**\nFor ${day}. Caption to copy:\n\`\`\`\n${post.caption}\n\`\`\``,
      allowed_mentions: { parse: [] },
    }),
  );
  form.set("files[0]", new Blob([readFileSync(file)], { type: "video/mp4" }), basename(file));
  const res = await fetch(url, { method: "POST", body: form });
  if (!res.ok) throw new Error(`Discord refused the video: ${res.status} ${await res.text()}`);
  console.log("Discord: sent");
}

export async function toNextcloud(file: string, post: Post) {
  const base = process.env["NEXTCLOUD_URL"]?.replace(/\/+$/, "");
  const user = process.env["NEXTCLOUD_USER"];
  const pass = process.env["NEXTCLOUD_APP_PASSWORD"];
  if (!base || !user || !pass) return console.log("Nextcloud: skipped (not set up)");
  const headers = { Authorization: `Basic ${Buffer.from(`${user}:${pass}`).toString("base64")}` };
  const folder = `${base}/remote.php/dav/files/${encodeURIComponent(user)}/UTTT%20videos`;
  const made = await fetch(folder, { method: "MKCOL", headers });
  if (!made.ok && made.status !== 405) throw new Error(`Nextcloud folder failed: ${made.status}`); // 405 = exists
  const name = basename(file);
  for (const [n, body] of [
    [name, readFileSync(file)],
    [name.replace(/\.mp4$/, ".txt"), Buffer.from(`${post.title}\n\n${post.caption}\n`)],
  ] as const) {
    const res = await fetch(`${folder}/${encodeURIComponent(n)}`, { method: "PUT", headers, body });
    if (!res.ok) throw new Error(`Nextcloud refused ${n}: ${res.status}`);
  }
  console.log("Nextcloud: saved");
}
