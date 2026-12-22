/**
 * CrazyGames SDK v3 (https://docs.crazygames.com/sdk/intro/). The game never waits for it: if
 * the script is blocked, slow, or running on another domain, everything here does nothing.
 */
type AdCallbacks = { adStarted: () => void; adFinished: () => void; adError: (e: unknown) => void };
type Settings = { muteAudio?: boolean };
interface CrazySdk {
  init(): Promise<void>;
  environment: "uninitialized" | "local" | "crazygames" | "disabled";
  game: {
    gameplayStart(): void;
    gameplayStop(): void;
    happytime(): void;
    settings?: Settings;
    addSettingsChangeListener(cb: (s: Settings) => void): void;
  };
  ad: { requestAd(type: "midgame", cb: AdCallbacks): void };
  data: { getItem(k: string): string | null; setItem(k: string, v: string): void };
}
declare global {
  interface Window {
    CrazyGames?: { SDK: CrazySdk };
  }
}

const SCRIPT = "https://sdk.crazygames.com/crazygames-sdk-v3.js";
/** How long to wait for an ad to begin before letting the player carry on. */
const AD_WAIT_MS = 6000;

let sdk: CrazySdk | null = null;
let playing = false;

/** SDK methods can throw (a module switched off, for example); that must never stop the game. */
function attempt<T>(fn: (s: CrazySdk) => T): T | undefined {
  if (!sdk) return undefined;
  try {
    return fn(sdk);
  } catch {
    return undefined;
  }
}

export function connectSdk(on: { ready: () => void; mute: (muted: boolean) => void }) {
  const script = document.createElement("script");
  script.src = SCRIPT;
  script.async = true;
  script.onload = async () => {
    try {
      const s = window.CrazyGames!.SDK;
      await s.init();
      if (s.environment !== "local" && s.environment !== "crazygames") return;
      sdk = s;
    } catch {
      return;
    }
    if (playing) attempt((s) => s.game.gameplayStart());
    attempt((s) => {
      on.mute(s.game.settings?.muteAudio === true);
      s.game.addSettingsChangeListener((n) => on.mute(n.muteAudio === true));
    });
    on.ready();
  };
  document.head.append(script);
}

/** Tells CrazyGames when the player is in a game and when they are on a break. */
export function setPlaying(next: boolean) {
  if (next === playing) return;
  playing = next;
  attempt((s) => (next ? s.game.gameplayStart() : s.game.gameplayStop()));
}

export const celebrate = () => attempt((s) => s.game.happytime());

/** Needs "Progress Save" switched on when the game is submitted. */
export const loadSave = (key: string) => attempt((s) => s.data.getItem(key)) ?? null;
export const writeSave = (key: string, value: string) => attempt((s) => s.data.setItem(key, value));

export type AdPhase = "waiting" | "playing" | null;

/**
 * Asks for an ad between two games, then calls `carryOn` once. CrazyGames decides whether one
 * shows; during Basic Launch it always declines, and the next game starts straight away.
 */
export function adBreak(phase: (p: AdPhase) => void, carryOn: () => void) {
  let finished = false;
  const finish = () => {
    clearTimeout(timer);
    phase(null);
    if (!finished) carryOn();
    finished = true;
  };
  const timer = setTimeout(finish, AD_WAIT_MS);
  phase("waiting");
  const asked = attempt((s) => {
    s.ad.requestAd("midgame", {
      adStarted: () => {
        clearTimeout(timer);
        phase("playing");
      },
      adFinished: finish,
      adError: finish,
    });
    return true;
  });
  if (!asked) finish();
}
