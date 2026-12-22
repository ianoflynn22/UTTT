/**
 * Browsers that block third-party cookies can make `localStorage` throw inside an iframe, which
 * is how CrazyGames shows every game. Swap in a store that lasts until the tab closes, so the
 * game (and the shared sound code, which reads localStorage directly) keeps working.
 */
export function ensureStorage() {
  try {
    window.localStorage.getItem("uttt");
  } catch {
    const data = new Map<string, string>();
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: (k: string) => data.get(k) ?? null,
        setItem: (k: string, v: string) => void data.set(k, String(v)),
        removeItem: (k: string) => void data.delete(k),
      },
    });
  }
}
