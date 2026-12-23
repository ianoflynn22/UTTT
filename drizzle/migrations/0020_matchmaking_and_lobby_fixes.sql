-- Matchmaking: one caller at a time per mode, so two people searching at the same moment always find each other.
-- Searching clients call this every 10 seconds, so a queue entry older than 75 seconds is someone who has left.
-- Friend games (created_by set) no longer count as the player's current matchmaking game.
CREATE OR REPLACE FUNCTION public.find_or_create_match(_mode text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE me uuid := auth.uid(); opp uuid; gid uuid;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;
  IF _mode NOT IN ('ttt','tttplus','ultimate','ultimateplus') THEN RAISE EXCEPTION 'INVALID'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('find_or_create_match:' || _mode));

  SELECT id INTO gid FROM public.games
  WHERE status = 'active' AND created_by IS NULL AND (player_x = me OR player_o = me) AND mode = _mode
  ORDER BY created_at DESC LIMIT 1;
  IF gid IS NOT NULL THEN
    DELETE FROM public.matchmaking_queue WHERE user_id = me AND mode = _mode;
    RETURN gid;
  END IF;

  SELECT mq.user_id INTO opp FROM public.matchmaking_queue mq
  WHERE mq.mode = _mode AND mq.user_id <> me
    AND mq.created_at > now() - interval '75 seconds'
    AND NOT public.is_blocked(me, mq.user_id)
    AND NOT EXISTS (
      SELECT 1 FROM public.games g
      WHERE g.status = 'active' AND g.created_by IS NULL AND g.mode = _mode
        AND (g.player_x = mq.user_id OR g.player_o = mq.user_id)
    )
  ORDER BY mq.created_at ASC LIMIT 1
  FOR UPDATE SKIP LOCKED;

  IF opp IS NOT NULL THEN
    DELETE FROM public.matchmaking_queue WHERE user_id IN (me, opp) AND mode = _mode;
    INSERT INTO public.games (mode, state, status, player_x, player_o)
    SELECT _mode, public.initial_state(_mode), 'active',
      CASE WHEN flip THEN opp ELSE me END, CASE WHEN flip THEN me ELSE opp END
    FROM (SELECT random() < 0.5 AS flip) f
    RETURNING id INTO gid;
    RETURN gid;
  END IF;

  INSERT INTO public.matchmaking_queue (user_id, mode) VALUES (me, _mode)
  ON CONFLICT (user_id, mode) DO UPDATE SET created_at = now();
  RETURN NULL;
END $$;

-- Shared game links: a phone suspends the host's page while they send the link from another app,
-- so keep the lobby open for 10 minutes after the last heartbeat instead of 60 seconds.
CREATE OR REPLACE FUNCTION public.open_lobby(_username text)
RETURNS TABLE(game_id uuid, mode text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT g.id, g.mode FROM public.games g JOIN public.profiles p ON p.id = g.created_by
  WHERE lower(p.username) = lower(_username) AND g.status = 'waiting' AND g.player_o IS NULL
    AND g.updated_at > now() - interval '10 minutes'
  ORDER BY g.created_at DESC LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.join_lobby(_game_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE me uuid := auth.uid(); g public.games%ROWTYPE;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;
  SELECT * INTO g FROM public.games WHERE id = _game_id FOR UPDATE;
  IF NOT FOUND OR g.status <> 'waiting' OR g.player_o IS NOT NULL OR g.updated_at < now() - interval '10 minutes' THEN
    RAISE EXCEPTION 'LOBBY_CLOSED';
  END IF;
  IF g.created_by = me THEN RAISE EXCEPTION 'SELF'; END IF;
  IF public.is_blocked(me, g.created_by) THEN RAISE EXCEPTION 'LOBBY_CLOSED'; END IF;
  UPDATE public.friendships SET status = 'accepted', updated_at = now()
    WHERE (requester_id = me AND addressee_id = g.created_by) OR (requester_id = g.created_by AND addressee_id = me);
  IF NOT FOUND THEN
    INSERT INTO public.friendships (requester_id, addressee_id, status) VALUES (g.created_by, me, 'accepted');
  END IF;
  IF random() < 0.5 THEN
    UPDATE public.games SET player_o = me, status = 'active', updated_at = now() WHERE id = _game_id;
  ELSE
    UPDATE public.games SET player_o = g.player_x, player_x = me, status = 'active', updated_at = now() WHERE id = _game_id;
  END IF;
  RETURN _game_id;
END $$;
