import { useEffect, useState, useSyncExternalStore } from "react";
import { Download } from "lucide-react";

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

// The browser offers its install prompt once, soon after the page loads, so it is kept here for every
// InstallButton, including ones that appear later.
let prompt: BIP | null = null;
const listeners = new Set<() => void>();
const setPrompt = (e: BIP | null) => {
  prompt = e;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
if (typeof window !== "undefined")
  window.addEventListener("beforeinstallprompt", (e) => {
    if (window.matchMedia("(display-mode: standalone)").matches) return;
    e.preventDefault();
    setPrompt(e as BIP);
  });

// One-tap install: uses the browser's install prompt on Android/desktop; iPhone gets Share → Add to Home Screen tips.
// With a label it is a text button for use inside a page; without one it is the compact header button.
export function InstallButton({ label }: { label?: string }) {
  const evt = useSyncExternalStore(
    subscribe,
    () => prompt,
    () => null,
  );
  const [ios, setIos] = useState(false);
  const [tip, setTip] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) return;
    setIos(
      /iphone|ipad|ipod/i.test(navigator.userAgent) &&
        !("standalone" in navigator && (navigator as { standalone?: boolean }).standalone),
    );
  }, []);
  if (!evt && !ios) return null;
  const click = async () => {
    if (evt) {
      await evt.prompt();
      await evt.userChoice;
      setPrompt(null);
    } else setTip((t) => !t);
  };
  const how = "Tap the Share button in Safari, then “Add to Home Screen”.";
  if (label)
    return (
      <>
        <button
          type="button"
          onClick={click}
          className="rounded-full border px-4 py-2 text-sm hover:border-primary"
        >
          {label}
        </button>
        {tip && <p className="basis-full text-sm text-muted-foreground">{how}</p>}
      </>
    );
  return (
    <div className="relative">
      <button
        type="button"
        onClick={click}
        aria-label="Install the app"
        title="Install the app"
        className="ml-1 inline-flex h-9 w-9 sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-md border sm:px-3 text-sm text-muted-foreground hover:text-foreground"
      >
        <Download className="h-4 w-4" /> <span className="hidden sm:inline">Install</span>
      </button>
      {tip && (
        <p className="fixed right-3 top-14 z-50 w-56 sm:absolute sm:right-0 sm:top-11 rounded-md border bg-popover p-3 text-xs text-popover-foreground shadow">
          {how}
        </p>
      )}
    </div>
  );
}
