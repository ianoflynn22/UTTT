import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/hooks/use-session";
import {
  addSolvedDays,
  clearUnsaved,
  PROGRESS_EVENT,
  saveDailyBest,
  unsavedSolves,
} from "@/lib/progress";
import { submitPuzzleSolve } from "@/lib/puzzle.functions";

/** Saves puzzles solved in this browser to the signed-in account. Failures stay queued for the next visit. */
export function useSaveSolves() {
  const submit = useServerFn(submitPuzzleSolve);
  const qc = useQueryClient();
  return async () => {
    for (const [day, solve] of Object.entries(unsavedSolves())) {
      try {
        await submit({ data: { day, ...solve } });
        clearUnsaved(day);
        qc.invalidateQueries({ queryKey: ["puzzle-streaks"] });
        qc.invalidateQueries({ queryKey: ["puzzle-day-scores", day] });
      } catch {
        /* offline or signed out: try again next time */
      }
    }
  };
}

/**
 * On sign-in: puzzles solved while signed out go to the account, and solves from the player's other
 * devices come back, so the streak is the same everywhere.
 */
export function PuzzleSync() {
  const userId = useUser()?.id;
  const save = useSaveSolves();
  useEffect(() => {
    if (!userId) return;
    let stopped = false;
    void save();
    void supabase
      .from("puzzle_solves")
      .select("day, moves")
      .eq("user_id", userId)
      .then(({ data }) => {
        if (stopped || !data) return;
        for (const r of data) if (r.moves) saveDailyBest(r.day, r.moves);
        if (addSolvedDays(data.map((r) => r.day))) window.dispatchEvent(new Event(PROGRESS_EVENT));
      });
    return () => {
      stopped = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per account
  }, [userId]);
  return null;
}
