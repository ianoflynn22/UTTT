import { createServerFn } from "@tanstack/react-start";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

// Publisher ID is public (it is also in ads.txt and the head meta tag). Slot IDs
// are read from server secrets so they can be filled in without code edits.
export const ADSENSE_CLIENT = "ca-pub-7283981279162493";

export const getAdConfig = createServerFn({ method: "GET" }).handler(async () => ({
  client: process.env["GOOGLE_ADSENSE_CLIENT"] ?? ADSENSE_CLIENT,
  slotHeader: process.env["GOOGLE_ADSENSE_SLOT_HEADER"] ?? null,
  slotFooter: process.env["GOOGLE_ADSENSE_SLOT_FOOTER"] ?? null,
  slotSide: process.env["GOOGLE_ADSENSE_SLOT_SIDE"] ?? null,
}));

type AdSenseWindow = Window & { adsbygoogle?: unknown[] };

function useAdConfig() {
  const fetchConfig = useServerFn(getAdConfig);
  return useQuery({
    queryKey: ["ad-config"],
    queryFn: () => fetchConfig(),
    staleTime: 5 * 60_000,
  });
}

// The adsbygoogle.js script is loaded site-wide from the root head, so Google's
// own consent message (Privacy & messaging in AdSense, required in the EEA/UK)
// handles ad and analytics consent via Google consent mode (see CONSENT_DEFAULTS_SCRIPT). A slot renders
// nothing until its slot ID is configured: empty "Advertisement" boxes make the
// site look unfinished to AdSense reviewers.
function AdFrame({
  slotKey,
  className,
  ratioClass,
}: {
  slotKey: "footer" | "header" | "side";
  className?: string;
  ratioClass: string;
}) {
  const { data } = useAdConfig();
  // false until mounted, so SSR and first client render agree.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const client = data?.client ?? null;
  const slot =
    slotKey === "footer" ? data?.slotFooter : slotKey === "header" ? data?.slotHeader : data?.slotSide;
  const live = !!(mounted && client && slot);

  useEffect(() => {
    if (!live) return;
    const w = window as AdSenseWindow;
    (w.adsbygoogle = w.adsbygoogle || []).push({});
  }, [live, client, slot]);

  if (!live) return null;
  return (
    <ins
      className={cn("adsbygoogle block", ratioClass, className)}
      style={{ display: "block" }}
      data-ad-client={client!}
      data-ad-slot={slot!}
      data-full-width-responsive="true"
    />
  );
}

export function AdHeaderBanner() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-3">
      <AdFrame
        slotKey="header"
        ratioClass="mx-auto h-[100px] max-w-[336px] sm:h-[90px] sm:max-w-[728px]"
        className="w-full"
      />
    </div>
  );
}

export function AdFooterBanner() {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-2 pt-6">
      <AdFrame
        slotKey="footer"
        ratioClass="mx-auto h-[100px] max-w-[336px] sm:h-[90px] sm:max-w-[728px]"
        className="w-full"
      />
    </div>
  );
}

export function GameAdLayout({ children }: { children: ReactNode }) {
  const { data } = useAdConfig();
  if (!data?.slotSide) return <>{children}</>;
  return (
    // Side rails only on very wide screens, with enough space that each rail sits at least ~150px from
    // the board (AdSense guidance for games, to avoid accidental clicks).
    <div className="mx-auto flex w-full max-w-[1400px] justify-center gap-16">
      <aside className="hidden w-40 shrink-0 2xl:block">
        <div className="sticky top-24">
          <AdFrame slotKey="side" ratioClass="h-[600px] w-full" />
        </div>
      </aside>
      <div className="min-w-0 max-w-5xl flex-1">{children}</div>
      <aside className="hidden w-40 shrink-0 2xl:block">
        <div className="sticky top-24">
          <AdFrame slotKey="side" ratioClass="h-[600px] w-full" />
        </div>
      </aside>
    </div>
  );
}
