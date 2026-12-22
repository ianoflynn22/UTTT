import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import { sitemapPathForLocation, sitemapStaticPaths, sitemapXML, type SitemapEntry } from "@/lib/sitemap";
import { dateKey } from "@/lib/puzzle";
import { ARCHIVE_START } from "./puzzle";

const BASE_URL = "https://utttplus.com";

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        if (!BASE_URL) {
          return new Response("Sitemap domain not configured", {
            status: 503,
            headers: { "Cache-Control": "no-store" },
          });
        }
        const router = await getRouterInstance();
        const entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));
        // One page per daily puzzle, from the first archived day up to today.
        const d = new Date();
        while (dateKey(d) >= ARCHIVE_START) {
          const key = dateKey(d);
          const location = router.buildLocation({ to: "/puzzle/$date", params: { date: key } });
          const path = sitemapPathForLocation(router, location, "/puzzle_/$date");
          if (path) entries.push({ path, lastmod: key });
          d.setUTCDate(d.getUTCDate() - 1);
        }
        if (entries.length === 0) {
          return new Response(
            'No pages are included in this sitemap. Check route decisions and ancestor exclusions. Setting "exclude-subtree" on the root excludes the entire site.',
            { status: 404, headers: { "Cache-Control": "no-store" } },
          );
        }
        return new Response(sitemapXML(BASE_URL, entries), {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});
