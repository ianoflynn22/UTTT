const KEY = "uttt-next";
const MAX_AGE = 60 * 60 * 1000;

/** Remembers where a signed-out visitor was heading. localStorage, because the confirmation email opens a new tab. */
export function rememberNext(path: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ path, at: Date.now() }));
  } catch {
    // Storage blocked: they land on their profile after signing in instead.
  }
}

/** Returns the remembered in-site path once, or null if there is none or it is over an hour old. */
export function takeNext(): string | null {
  try {
    const raw = localStorage.getItem(KEY);
    localStorage.removeItem(KEY);
    if (!raw) return null;
    const { path, at } = JSON.parse(raw) as { path?: unknown; at?: unknown };
    if (typeof path !== "string" || typeof at !== "number" || Date.now() - at > MAX_AGE) return null;
    return /^\/(?![/\\])/.test(path) ? path : null;
  } catch {
    return null;
  }
}
