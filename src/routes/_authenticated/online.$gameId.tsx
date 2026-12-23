import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BoardView, markClass } from "@/components/GameBoard";
import { applyMove, isPlusMode, MODE_INFO, replayStates, type GameState, type Move, type Player } from "@/lib/game";
import { flag } from "@/lib/countries";
import { endStalledGame, GAME_NOT_FOUND, getGame, makeMove, resign, type OnlineGameInfo } from "@/lib/online-api";
import { GameAdLayout } from "@/components/AdBanner";
import { track } from "@/lib/analytics";
const trackedGames = new Set<string>();
import { cn } from "@/lib/utils";
import { matchShareText } from "@/lib/match-share";

export const Route = createFileRoute("/_authenticated/online/$gameId")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Online game — Ultimate Tic-Tac-Toe Plus" },
      { name: "description", content: "Play a live rated online game of Ultimate Tic-Tac-Toe." },
      { property: "og:title", content: "Online game — Ultimate Tic-Tac-Toe Plus" },
      { property: "og:description", content: "Play a live rated online game." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OnlineGamePage,
});

function OnlineGamePage() {
  const { gameId } = Route.useParams();
  // A rematch changes only the id in the URL, so start each game with a clean slate.
  return <OnlineGame key={gameId} gameId={gameId} />;
}

function OnlineGame({ gameId }: { gameId: string }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [newElo, setNewElo] = useState<number | null>(null);
  const fetchGame = useServerFn(getGame);
  const playMoveFn = useServerFn(makeMove);
  const resignFn = useServerFn(resign);
  const endFn = useServerFn(endStalledGame);

  const { data: game, isLoading, error: loadError } = useQuery({
    queryKey: ["online-game", gameId],
    queryFn: () => fetchGame({ data: { gameId } }),
    refetchInterval: 4000,
    retry: false,
  });

  // Live updates: the board refreshes the moment your opponent moves.
  useEffect(() => {
    if (!gameId) return;
    const channel = supabase
      .channel(`game:${gameId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "games", filter: `id=eq.${gameId}` }, () => {
        qc.invalidateQueries({ queryKey: ["online-game", gameId] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [gameId, qc]);

  const moveMut = useMutation({
    mutationFn: (mv: Move) => playMoveFn({ data: { gameId, move: mv } }),
    onSuccess: async (res, mv) => {
      setError(null);
      // Show the saved board straight away, and drop any refresh that started before the move was saved.
      await qc.cancelQueries({ queryKey: ["online-game", gameId] });
      qc.setQueryData<OnlineGameInfo>(["online-game", gameId], (old) =>
        old && {
          ...old,
          state: res.state,
          status: res.finished ? "finished" : old.status,
          winner: res.winner,
          moves: [...(old.moves ?? []), mv],
          canEnd: null,
        },
      );
      if (res.elos && game) setNewElo(game.myRole === "X" ? res.elos.x : res.elos.o);
      qc.invalidateQueries({ queryKey: ["online-game", gameId] });
      qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["leaderboard"] });
    },
    onError: (e: Error) => {
      setError(e.message);
      qc.invalidateQueries({ queryKey: ["online-game", gameId] });
    },
  });

  const respond = async (accept: boolean) => {
    setError(null);
    const { error: rpcErr } = await supabase.rpc("respond_challenge", { _game_id: gameId, _accept: accept });
    if (rpcErr) {
      qc.invalidateQueries({ queryKey: ["online-game", gameId] });
      return setError("That didn't work. Check your connection and try again.");
    }
    qc.invalidateQueries({ queryKey: ["online-game", gameId] });
    qc.invalidateQueries({ queryKey: ["online-active-games"] });
    if (!accept) navigate({ to: "/online" });
  };

  const isLobby = !!game && game.status === "waiting" && game.createdByMe && !game.opponent;
  // Keep the lobby alive while the host is on this page; going elsewhere on the site closes it. Refreshing or
  // switching apps doesn't: the lobby then lapses by itself if the host never comes back.
  useEffect(() => {
    if (!isLobby) return;
    // Supabase calls are only sent once awaited or given a then(), so `void supabase.rpc(…)` would do nothing.
    const beat = () => { supabase.rpc("lobby_heartbeat", { _game_id: gameId }).then(() => {}); };
    beat();
    const t = setInterval(beat, 20000);
    const close = () => { supabase.rpc("respond_challenge", { _game_id: gameId, _accept: false }).then(() => {}); };
    // Phones pause the timer while the host is in another app, so check in as soon as they return.
    document.addEventListener("visibilitychange", beat);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", beat); close(); };
  }, [isLobby, gameId]);

  if (isLoading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <p className="text-sm text-muted-foreground">Loading game…</p>
      </main>
    );
  }
  const gone = loadError?.message === GAME_NOT_FOUND;
  if (!game || gone) {
    const challenged = game?.status === "waiting" && game.createdByMe ? game.opponent : null;
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <p className="text-sm text-muted-foreground">
          {challenged
            ? `${challenged.username} declined your challenge.`
            : game
              ? "This game was cancelled."
              : loadError && !gone
                ? "Couldn't load the game. Trying again…"
                : "Game not found."}
        </p>
        <Link to="/online" className="mt-4 inline-block rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
          Back to lobby
        </Link>
      </main>
    );
  }

  const calledOff = game.status === "abandoned";
  const finished = game.status === "finished" || calledOff || game.state.over;
  // The match record is the source of truth: a resignation has a winner even though the board doesn't.
  const winner: Player | null = finished ? (game.winner ?? game.state.winner) : null;
  const state = game.state;
  const oppName = game.opponent ? `${flag(game.opponent.country)} ${game.opponent.username}` : "player";
  const waiting = game.status === "waiting";
  if (finished && !calledOff && typeof window !== "undefined" && !trackedGames.has(game.id)) {
    trackedGames.add(game.id);
    track("game_complete", { mode: game.mode, type: "online", result: winner === null ? "draw" : winner === game.myRole ? "win" : "loss" });
  }
  const myTurn = !waiting && !finished && state.current === game.myRole;
  const locked = waiting || finished || !myTurn || moveMut.isPending;

  const status = waiting
    ? isLobby
      ? "Waiting for someone to join…"
      : game.createdByMe
      ? `Waiting for ${oppName} to accept your challenge…`
      : `${oppName} has challenged you!`
    : calledOff
      ? "Game called off"
    : finished
      ? winner === null
        ? "It's a draw"
        : winner === game.myRole
          ? game.timedOut ? `You win — ${oppName} left` : game.resigned ? `You win — ${oppName} resigned` : "You win!"
          : game.timedOut ? "You lost — you were away too long" : game.resigned ? "You resigned" : `${oppName} wins`
      : myTurn
        ? "Your move"
        : "Opponent's move…";

  // Draw our own mark at once. Plus modes wait for the server, which decides whether it becomes a +.
  const shown = moveMut.isPending && moveMut.variables && !isPlusMode(game.mode) ? applyMove(state, moveMut.variables) : state;

  const resultClass = finished && winner ? (winner === game.myRole ? "text-primary" : markClass(winner)) : "";

  return (
    <main className="min-h-[calc(100vh-57px)] px-4 py-8">
      <GameAdLayout>
      <div className="mx-auto max-w-5xl">
        <header className="text-center">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">{MODE_INFO[game.mode].name} · Online</p>
          <h1 className="mt-2 font-display text-2xl font-bold sm:text-3xl">{status}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            You play as{" "}
            <span className={cn("font-bold", markClass(game.myRole))}>{game.myRole}</span>
            {game.opponent && <> · {flag(game.opponent.country)} {game.opponent.username} ({game.opponent.elo})</>}
            {" · You: "}
            <span className="font-mono text-primary">{newElo ?? game.myElo}</span>
          </p>
          {waiting && (
            <div className="mt-3 flex justify-center gap-2">
              {isLobby ? (
                <LobbyShare onCancel={() => respond(false)} />
              ) : game.createdByMe ? (
                <button onClick={() => respond(false)} className="rounded-md border px-4 py-2 text-sm">Cancel challenge</button>
              ) : (
                <>
                  <button onClick={() => respond(true)} className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">Accept</button>
                  <button onClick={() => respond(false)} className="rounded-md border px-4 py-2 text-sm">Decline</button>
                </>
              )}
            </div>
          )}
          {finished && (
            <p className="mt-2 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 font-mono text-xs uppercase text-muted-foreground">
              {winner ? (
                <>
                  <span className={resultClass}>{winner}</span> wins{game.timedOut ? " by default" : game.resigned ? " by resignation" : ""}
                </>
              ) : (
                <>{calledOff ? "No result" : "Draw"}</>
              )}
              {" · "}{game.friendGame ? "Unrated friend game" : calledOff ? "Ratings unchanged" : "Rated"}
            </p>
          )}
          {loadError && !finished && <p className="mt-2 text-sm text-muted-foreground" role="status">Connection lost. Reconnecting…</p>}
          {game.canEnd && (
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm">
              <span className="text-muted-foreground">
                {game.canEnd === "win" ? `${oppName} seems to have left.` : `${oppName} hasn't made a move.`}
              </span>
              <button
                onClick={() =>
                  endFn({ data: { gameId } })
                    .catch((e: Error) => setError(e.message))
                    .finally(() => {
                      qc.invalidateQueries({ queryKey: ["online-game", gameId] });
                      qc.invalidateQueries({ queryKey: ["profile"] });
                      qc.invalidateQueries({ queryKey: ["leaderboard"] });
                    })
                }
                className="rounded-md bg-primary px-3 py-1.5 font-bold text-primary-foreground"
              >
                {game.canEnd === "win" ? "Claim the win" : "Leave game (no rating change)"}
              </button>
            </div>
          )}
          {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
        </header>

        {finished ? (
          <Replay game={game} winner={winner} />
        ) : (
          <BoardView state={shown} locked={locked} onPlay={(mv) => moveMut.mutate(mv)} />
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {waiting && !game.createdByMe && null}
          {game.status === "active" && (
            <button
              onClick={() => {
                if (window.confirm("Resign this game? It counts as a loss.")) {
                  resignFn({ data: { gameId } })
                    .then((res) => {
                      if (res.elos) setNewElo(game.myRole === "X" ? res.elos.x : res.elos.o);
                      qc.invalidateQueries({ queryKey: ["online-game", gameId] });
                      qc.invalidateQueries({ queryKey: ["profile"] });
                      qc.invalidateQueries({ queryKey: ["leaderboard"] });
                    })
                    .catch((e: Error) => setError(e.message));
                }
              }}
              className="rounded-md border px-4 py-2 text-sm text-muted-foreground hover:text-destructive"
            >
              Resign
            </button>
          )}
          {game.friendGame && (game.status === "active" || (game.status === "waiting" && !isLobby)) && (
            <button
              onClick={async () => {
                if (!window.confirm("Delete this game? It disappears for both players.")) return;
                const { error } = await supabase.rpc("delete_friend_game", { _game_id: gameId });
                if (error) return setError("Couldn't delete this game.");
                navigate({ to: "/friends" });
              }}
              className="rounded-md border px-4 py-2 text-sm text-muted-foreground hover:text-destructive"
            >
              Delete game
            </button>
          )}
          {finished && !calledOff && game.opponent && <Rematch game={game} opponentId={game.opponent.id} onError={setError} />}
          {finished && !game.friendGame && (
            <Link to="/online" search={{ auto: game.mode }} className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
              Play next match
            </Link>
          )}
          {finished && <ShareMatch game={game} winner={winner} />}
          <Link to="/online" className="rounded-md border bg-card px-4 py-2 text-sm">Back to lobby</Link>
        </div>
      </div>
      </GameAdLayout>
    </main>
  );
}

/** Starts a rematch, or joins the one the opponent has already asked for. */
function Rematch({ game, opponentId, onError }: { game: OnlineGameInfo; opponentId: string; onError: (msg: string | null) => void }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  // Any open game with this opponent in this mode; the database allows only one at a time.
  const { data: open, refetch } = useQuery({
    queryKey: ["rematch", game.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("games")
        .select("id, status, created_by")
        .eq("mode", game.mode)
        .in("status", ["waiting", "active"])
        .or(`player_x.eq.${opponentId},player_o.eq.${opponentId}`)
        .order("created_at", { ascending: false })
        .limit(1);
      if (error) throw error;
      return data[0] ?? null;
    },
    refetchInterval: 4000,
  });
  const invited = open?.status === "waiting" && open.created_by === opponentId;

  const start = async () => {
    onError(null);
    setBusy(true);
    try {
      let next = (await refetch()).data;
      if (!next) {
        const { data: gid } = await supabase.rpc("rematch_opponent", { _game_id: game.id });
        if (gid) track("challenge_send", { mode: game.mode, type: "rematch" });
        // No id usually means the opponent asked at the same moment, so look for their game.
        next = gid ? { id: gid, status: "waiting", created_by: null } : (await refetch()).data;
      }
      if (!next) return onError("Couldn't start a rematch. Try again.");
      if (next.status === "waiting" && next.created_by === opponentId) {
        const { error } = await supabase.rpc("respond_challenge", { _game_id: next.id, _accept: true });
        if (error) return onError("That rematch is no longer open. Try again.");
      }
      navigate({ to: "/online/$gameId", params: { gameId: next.id } });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {invited && (
        <p className="basis-full text-center text-sm font-bold" role="status">{game.opponent?.username} wants a rematch!</p>
      )}
      <button onClick={start} disabled={busy} className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-60">
        {invited ? "Accept rematch" : "Rematch"}
      </button>
    </>
  );
}

function LobbyShare({ onCancel }: { onCancel: () => void }) {
  const [copied, setCopied] = useState(false);
  const { data: name } = useQuery({
    queryKey: ["my-username"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      const { data: p } = await supabase.from("profiles").select("username").eq("id", u.user.id).single();
      return p?.username ?? null;
    },
  });
  if (!name) return null;
  const url = `${window.location.origin}/c/${encodeURIComponent(name)}`;
  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: "Play me at UTTT+", text: `${name} challenges you to Ultimate Tic-Tac-Toe!`, url }); return; } catch (e) { if ((e as Error)?.name === "AbortError") return; }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="flex flex-col items-center gap-2">
      <code className="rounded border px-2 py-1 font-mono text-xs">{url}</code>
      <p className="text-xs text-muted-foreground">Stay on this page — the link stops working if you leave.</p>
      <div className="flex gap-2">
        <button onClick={share} className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">{copied ? "Copied!" : "Share link"}</button>
        <button onClick={onCancel} className="rounded-md border px-4 py-2 text-sm">Cancel</button>
      </div>
    </div>
  );
}

function EloCard({ name, role, before, delta, won }: { name: string; role: Player; before: number | null; delta: number | null; won: boolean }) {
  const after = before !== null && delta !== null ? before + delta : null;
  return (
    <div className={cn("rounded-lg border bg-card px-4 py-3 text-left", won && "border-primary")}>
      <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
        <span className={cn("font-bold", markClass(role))}>{role}</span> · {won ? "Winner" : "Player"}
      </p>
      <p className="mt-1 truncate font-display font-bold">{name}</p>
      <p className="mt-1 text-sm">
        {before !== null ? <span className="text-muted-foreground">{before} → </span> : null}
        {after !== null ? <span className="font-bold">{after}</span> : null}
        {delta !== null && (
          <span className={cn("ml-2 font-mono text-xs", delta > 0 ? "text-player-o" : delta < 0 ? "text-destructive" : "text-muted-foreground")}>
            {delta > 0 ? `+${delta}` : delta}
          </span>
        )}
      </p>
    </div>
  );
}

function Replay({ game, winner }: { game: Awaited<ReturnType<typeof getGame>>; winner: Player | null }) {
  const states = replayStates(game.mode, game.moves ?? [], game.state);
  const last = states.length - 1;
  const [i, setI] = useState(last);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    if (i >= last) { setPlaying(false); return; }
    const t = setTimeout(() => setI((n) => Math.min(last, n + 1)), 700);
    return () => clearTimeout(t);
  }, [playing, i, last]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") { setPlaying(false); setI((n) => Math.max(0, n - 1)); }
      else if (e.key === "ArrowRight") { setPlaying(false); setI((n) => Math.min(last, n + 1)); }
      else if (e.key === "Home") { setPlaying(false); setI(0); }
      else if (e.key === "End") { setPlaying(false); setI(last); }
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last]);
  // At the end show the real final board (exact + marks); earlier steps use the rebuilt positions.
  const view: GameState = i === last ? game.state : states[i]!;
  const opp = game.opponent ? `${flag(game.opponent.country)} ${game.opponent.username}` : "Opponent";
  const me = game.myName ?? "You";
  const xName = game.myRole === "X" ? me : opp;
  const oName = game.myRole === "O" ? me : opp;
  const e = game.elo;
  const btn = "rounded-md border bg-card px-3 py-2 text-sm disabled:opacity-40";
  return (
    <>
      <div className="mx-auto mt-6 grid max-w-xl grid-cols-2 gap-3">
        <EloCard name={xName} role="X" before={game.friendGame ? null : e?.xBefore ?? null} delta={game.friendGame ? null : e?.xDelta ?? null} won={winner === "X"} />
        <EloCard name={oName} role="O" before={game.friendGame ? null : e?.oBefore ?? null} delta={game.friendGame ? null : e?.oDelta ?? null} won={winner === "O"} />
      </div>
      <div className="mx-auto mt-4 flex max-w-xl flex-wrap items-center justify-center gap-2">
        <span className="rounded-full bg-primary/15 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-primary">Replay</span>
        <button className={btn} onClick={() => { setPlaying(false); setI(0); }} disabled={i === 0} aria-label="First move">⏮</button>
        <button className={btn} onClick={() => { setPlaying(false); setI(Math.max(0, i - 1)); }} disabled={i === 0} aria-label="Previous move">◀</button>
        <button className={btn} onClick={() => { if (i >= last) setI(0); setPlaying((p) => !p); }} disabled={last === 0} aria-label={playing ? "Pause" : "Play"}>{playing ? "❚❚" : "▶"}</button>
        <button className={btn} onClick={() => { setPlaying(false); setI(Math.min(last, i + 1)); }} disabled={i === last} aria-label="Next move">▶▶</button>
        <button className={btn} onClick={() => { setPlaying(false); setI(last); }} disabled={i === last} aria-label="Last move">⏭</button>
        <span className="font-mono text-xs text-muted-foreground">Move {i}/{last}</span>
      </div>
      <p className="mt-1 hidden text-center text-xs text-muted-foreground sm:block">Use ← → keys to step through moves</p>
      <BoardView state={view} locked onPlay={() => {}} hintBoard={view.over ? null : view.target} />
    </>
  );
}

function ShareMatch({ game, winner }: { game: NonNullable<Awaited<ReturnType<typeof getGame>>>; winner: Player | null }) {
  const [copied, setCopied] = useState(false);
  const delta = game.myRole === "X" ? game.elo?.xDelta ?? null : game.elo?.oDelta ?? null;
  const text = matchShareText({
    modeName: MODE_INFO[game.mode].name,
    result: !winner ? "draw" : winner === game.myRole ? "win" : "loss",
    opponent: game.opponent?.username ?? null,
    delta,
    moves: game.moves?.length ?? 0,
    resigned: !!game.resigned && !game.timedOut,
    rated: !game.friendGame,
  });
  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ text }); return; } catch (e) { if ((e as Error)?.name === "AbortError") return; }
    }
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button onClick={share} className="rounded-md border border-primary px-4 py-2 text-sm font-bold text-primary">
      {copied ? "Copied!" : "Share match"}
    </button>
  );
}
