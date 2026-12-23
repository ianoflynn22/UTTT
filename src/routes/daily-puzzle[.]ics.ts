import { createFileRoute } from "@tanstack/react-router";
import { dailyReminderIcs } from "@/lib/reminder";

/** Calendar file for Apple Calendar and Outlook. Served from a URL because iPhones open those straight into Calendar. */
export const Route = createFileRoute("/daily-puzzle.ics")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: () =>
        new Response(dailyReminderIcs(), {
          headers: {
            "Content-Type": "text/calendar; charset=utf-8",
            "Content-Disposition": 'inline; filename="daily-puzzle.ics"',
            "Cache-Control": "public, max-age=3600",
            "X-Robots-Tag": "noindex",
          },
        }),
    },
  },
});
