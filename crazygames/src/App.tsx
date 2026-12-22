import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { applyMove, MODE_INFO, newGame, type GameState, type Mode, type Move } from "@/lib/game";
import { loadAudio, playSound, setAudio } from "@/lib/sound";
import { Board, MarkIcon } from "./Board";
import { think } from "./bot";
import {
  finishLesson,
  lessonFor,
  LEVELS,
  MAX_STARS,
  mergeProgress,
  MODES,
  nextChallenge,
  parseProgress,
  recordWin,
  totalStars,
  type Opponent,
  type Progress,
} from "./progress";
import {
  adBreak,
  celebrate,
  connectSdk,
  loadSave,
  setPlaying,
  writeSave,
  type AdPhase,
} from "./sdk";
import { coachTip, headline, hint, MODE_LABEL, OPPONENT_LABEL } from "./words";

const SAVE_KEY = "uttt-crazygames";
const OPPONENTS: Opponent[] = [...LEVELS, "friend"];
const BOT_PAUSE_MS = 500;
const RESULT_DELAY_MS = 900;

type Setup = { mode: Mode; opponent: Opponent };
type Panel = { kind: "help" } | { kind: "result" } | { kind: "restart"; next: Setup } | null;

const movesMade = (s: GameState) => s.boards.flat().filter((c) => c !== null).length;

export function App() {
  const [progress, setProgress] = useState<Progress>(() =>
    parseProgress(localStorage.getItem(SAVE_KEY)),
  );
  const [setup, setSetup] = useState<Setup>({ mode: MODES[0]!, opponent: "easy" });
  const [game, setGame] = useState<GameState>(() => newGame(MODES[0]!));
  const [panel, setPanel] = useState<Panel>(null);
  const [round, setRound] = useState(0);
  const [confirmTap, setConfirmTap] = useState(false);
  const [newStar, setNewStar] = useState(false);
  const [ad, setAd] = useState<AdPhase>(null);
  const [siteMuted, setSiteMuted] = useState(false);
  const saveReady = useRef(false);

  const { mode, opponent } = setup;
  const botTurn = opponent !== "friend" && game.current === "O" && !game.over;
  const lesson = lessonFor(mode);
  const coaching = lesson && !progress.coached[lesson] && opponent !== "friend" && !game.over;

  useEffect(() => {
    connectSdk({
      mute: setSiteMuted,
      ready: () => {
        const account = parseProgress(loadSave(SAVE_KEY));
        saveReady.current = true;
        setProgress((device) => mergeProgress(device, account));
      },
    });
  }, []);

  useEffect(() => {
    const raw = JSON.stringify(progress);
    localStorage.setItem(SAVE_KEY, raw);
    // Never write to the CrazyGames save before reading it, or older progress would be lost.
    if (saveReady.current) writeSave(SAVE_KEY, raw);
  }, [progress]);

  // CrazyGames' own mute always wins over the button in the game.
  const silent = progress.muted || siteMuted || ad === "playing";
  useEffect(() => setAudio({ ...loadAudio(), muted: silent }), [silent]);

  useEffect(() => setPlaying(!game.over && !panel && !ad), [game.over, panel, ad]);

  const play = useCallback(
    (m: Move) => {
      const next = applyMove(game, m);
      if (next === game) return;
      const captured = next.completed[m.b] !== game.completed[m.b];
      const cheer = next.winner === "X" || (next.winner && opponent === "friend");
      const wild = next.boards[m.b]![m.c] === "+";
      playSound(cheer ? "win" : captured || wild || next.over ? "capture" : "move");
      setGame(next);
      if (!next.over) return;
      let after = progress;
      if (opponent !== "friend") {
        after = finishLesson(after, lessonFor(mode));
        if (next.winner === "X") after = recordWin(after, mode, opponent);
      }
      const earned = totalStars(after) > totalStars(progress);
      setNewStar(earned);
      if (earned && opponent === "hard") celebrate();
      setProgress(after);
    },
    [game, mode, opponent, progress],
  );

  // The bot's reply must use the newest `play` without restarting its thinking.
  const latestPlay = useRef(play);
  useEffect(() => {
    latestPlay.current = play;
  }, [play]);

  useEffect(() => {
    if (!botTurn) return;
    let current = true;
    const pause = new Promise((done) => setTimeout(done, BOT_PAUSE_MS));
    void Promise.all([think(game, opponent), pause]).then(([m]) => {
      if (current && m) latestPlay.current(m);
    });
    return () => {
      current = false;
    };
  }, [botTurn, game, opponent]);

  useEffect(() => {
    if (!game.over) return;
    const t = setTimeout(() => setPanel({ kind: "result" }), RESULT_DELAY_MS);
    return () => clearTimeout(t);
  }, [game.over]);

  const start = (next: Setup) => {
    setSetup(next);
    setRound((n) => n + 1);
    setGame(newGame(next.mode));
    setPanel(null);
    setNewStar(false);
    setConfirmTap(false);
  };
  /** Between two games is the one natural break, so it is the only place an ad may show. */
  const startAfterBreak = (next: Setup) => {
    if (!ad) adBreak(setAd, () => start(next));
  };
  /** Picking a new game part-way through one asks first. */
  const choose = (next: Setup) =>
    !game.over && movesMade(game) > 2 ? setPanel({ kind: "restart", next }) : start(next);

  const toggleMute = () => setProgress((p) => ({ ...p, muted: !p.muted }));
  const skipTips = () => setProgress((p) => finishLesson(p, lesson));
  const challenge = game.winner === "X" ? nextChallenge(progress, mode) : null;

  return (
    <>
      <main className="app" inert={panel !== null || ad !== null}>
        <header className="top">
          <h1>
            Ultimate Tic-Tac-Toe <span>Plus</span>
          </h1>
          <div className="tools">
            <p className="total" aria-label={`${totalStars(progress)} of ${MAX_STARS} stars`}>
              <Star on /> {totalStars(progress)}/{MAX_STARS}
            </p>
            <button type="button" className="icon" onClick={toggleMute} aria-pressed={silent}>
              <SoundIcon off={silent} />
              <span className="sr">{silent ? "Turn sound on" : "Turn sound off"}</span>
            </button>
            <button type="button" className="icon" onClick={() => setPanel({ kind: "help" })}>
              ?<span className="sr">How to play</span>
            </button>
          </div>
        </header>

        <section className="status" aria-live="polite" data-turn={game.over ? "" : game.current}>
          <h2>
            {(game.over ? game.winner : game.current) && (
              <MarkIcon mark={game.over ? game.winner! : game.current} />
            )}
            {headline(game, opponent)}
          </h2>
          <p className={coaching ? "tip" : undefined}>
            {confirmTap
              ? "Tap the square again to play it."
              : coaching
                ? coachTip(game)
                : hint(game)}{" "}
            {coaching && (
              <button type="button" className="link" onClick={skipTips}>
                Skip tips
              </button>
            )}
          </p>
        </section>

        <div className="arena">
          <Board
            key={round}
            state={game}
            locked={botTurn || game.over}
            onPlay={play}
            onConfirmNeeded={setConfirmTap}
          />
        </div>

        <section className="controls">
          <div className="modes" role="group" aria-label="Game">
            {MODES.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={m === mode}
                onClick={() => m !== mode && choose({ mode: m, opponent })}
              >
                {MODE_LABEL[m]}
                <Stars earned={progress.stars[m]} />
              </button>
            ))}
          </div>
          <div className="opponents" role="group" aria-label="Opponent">
            {OPPONENTS.map((o) => (
              <button
                key={o}
                type="button"
                aria-pressed={o === opponent}
                onClick={() => o !== opponent && choose({ mode, opponent: o })}
              >
                {OPPONENT_LABEL[o]}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="primary"
            onClick={() => (game.over ? startAfterBreak(setup) : choose(setup))}
          >
            New game
          </button>
        </section>
      </main>

      {ad !== null && <div className="veil" data-ad={ad} />}

      {panel?.kind === "help" && (
        <Dialog title={`How to play ${MODE_LABEL[mode]}`}>
          <p>{MODE_INFO[mode].rules}</p>
          <p>
            Click or tap a square to play. You can also move with the arrow keys and press Enter.
            Beat the bots to earn up to three stars in each game.
          </p>
          <button type="button" className="primary" autoFocus onClick={() => setPanel(null)}>
            Got it
          </button>
        </Dialog>
      )}

      {panel?.kind === "restart" && (
        <Dialog title="Start a new game?">
          <p>The game you're playing will be lost.</p>
          <button type="button" className="primary" autoFocus onClick={() => setPanel(null)}>
            Keep playing
          </button>
          <button type="button" onClick={() => start(panel.next)}>
            Start new game
          </button>
        </Dialog>
      )}

      {panel?.kind === "result" && (
        <Dialog title={headline(game, opponent)} mark={game.winner}>
          {opponent !== "friend" && (
            <>
              <Stars earned={progress.stars[mode]} big={newStar} />
              <p>{resultLine(game, setup, newStar, totalStars(progress))}</p>
            </>
          )}
          {challenge && opponent !== "friend" ? (
            <>
              <button
                type="button"
                className="primary"
                autoFocus
                onClick={() => startAfterBreak({ mode: challenge.mode, opponent: challenge.level })}
              >
                Next: {MODE_LABEL[challenge.mode]}, {OPPONENT_LABEL[challenge.level]}
              </button>
              <button type="button" onClick={() => startAfterBreak(setup)}>
                Play again
              </button>
            </>
          ) : (
            <button
              type="button"
              className="primary"
              autoFocus
              onClick={() => startAfterBreak(setup)}
            >
              Play again
            </button>
          )}
          <button type="button" className="link" onClick={() => setPanel(null)}>
            Look at the board
          </button>
        </Dialog>
      )}
    </>
  );
}

function resultLine(game: GameState, { mode, opponent }: Setup, newStar: boolean, total: number) {
  const bot = OPPONENT_LABEL[opponent].toLowerCase();
  if (game.winner !== "X") return `Beat the ${bot} to earn stars in ${MODE_LABEL[mode]}.`;
  if (total === MAX_STARS) return "Every star earned. You've beaten every bot in every game.";
  return newStar ? `You beat the ${bot} and earned a new star.` : `You beat the ${bot} again.`;
}

function Dialog({
  title,
  mark,
  children,
}: {
  title: string;
  mark?: GameState["winner"];
  children: ReactNode;
}) {
  return (
    <div className="overlay">
      <div className="dialog" role="dialog" aria-modal="true" aria-label={title}>
        {mark && <MarkIcon mark={mark} />}
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}

function Star({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="star" data-on={on || undefined} aria-hidden>
      <path d="m12 2.6 2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z" />
    </svg>
  );
}

function Stars({ earned, big }: { earned: number; big?: boolean }) {
  return (
    <span
      className="stars"
      data-big={big || undefined}
      role="img"
      aria-label={`${earned} of ${LEVELS.length} stars`}
    >
      {LEVELS.map((l, i) => (
        <Star key={l} on={i < earned} />
      ))}
    </span>
  );
}

function SoundIcon({ off }: { off: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="sound" aria-hidden>
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
      <path d={off ? "m16 9.5 5 5m0-5-5 5" : "M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"} />
    </svg>
  );
}
