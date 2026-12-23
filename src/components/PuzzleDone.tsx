import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { InstallButton } from "@/components/InstallButton";
import { track } from "@/lib/analytics";
import { hintedDays, nextUnsolvedPast, shiftDay, solvedDays, streakOn } from "@/lib/progress";
import { googleCalendarUrl } from "@/lib/reminder";
import { cn } from "@/lib/utils";

const weekday = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "narrow", timeZone: "UTC" });

/** Shown under the board once a puzzle is solved: the result, the streak, and what to come back for. */
export function PuzzleDone({
  day,
  today,
  archive,
  hinted,
  signedIn,
  summary,
  actions,
  countdown,
  onNewPuzzle,
}: {
  day: string;
  today: string;
  archive: boolean;
  hinted: boolean;
  signedIn: boolean;
  summary: string;
  actions: ReactNode;
  countdown: ReactNode;
  onNewPuzzle: () => void;
}) {
  const [remind, setRemind] = useState(false);
  const solved = solvedDays();
  const streak = streakOn(today, solved, hintedDays());
  const week = Array.from({ length: 7 }, (_, i) => shiftDay(today, i - 6));
  const past = nextUnsolvedPast(today, day);
  const todayOpen = !solved.includes(today) && !hintedDays().includes(today);
  const pill = "rounded-full border px-4 py-2 text-sm";
  return (
    <section className="mx-auto mt-4 max-w-xl rounded-xl border bg-card p-4 text-center sm:p-5">
      <h2 className="font-display text-xl font-bold">
        {archive
          ? "Solved!"
          : hinted
            ? "Solved with a hint"
            : `${streak === 1 ? "Streak started: 1 day" : `${streak}-day streak`}`}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{summary}</p>

      {!archive && (
        <ol className="mt-4 flex justify-center gap-2" aria-label="Your last seven days">
          {week.map((d) => {
            const done = solved.includes(d);
            return (
              <li key={d} className="grid justify-items-center gap-1 text-xs text-muted-foreground">
                <span aria-hidden="true">{weekday(d)}</span>
                <span
                  className={cn(
                    "grid h-8 w-8 place-items-center rounded-full border",
                    done && "border-primary bg-primary text-primary-foreground",
                    d === today && !done && "border-primary",
                  )}
                >
                  {done && <Check className="h-4 w-4" aria-hidden="true" />}
                  <span className="sr-only">
                    {d}: {done ? "solved" : "not solved"}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-sm">{actions}</div>

      <div className="mt-4 border-t pt-4">
        {!archive && day === today && <div className="mb-3">{countdown}</div>}
        <div className="flex flex-wrap justify-center gap-2">
          {(archive ? todayOpen : day !== today) && (
            <Link
              to="/puzzle"
              onClick={onNewPuzzle}
              className={cn(pill, "border-primary font-bold text-primary")}
            >
              Play today's puzzle
            </Link>
          )}
          {past && (
            <Link
              to="/puzzle"
              search={{ date: past }}
              onClick={() => track("puzzle_next_past", { from: day, to: past })}
              className={cn(pill, "hover:border-primary")}
            >
              {past === shiftDay(today, -1) ? "Play yesterday's puzzle" : "Play a past puzzle"}
            </Link>
          )}
          <button
            type="button"
            aria-expanded={remind}
            onClick={() => {
              if (!remind) track("puzzle_reminder_open");
              setRemind((r) => !r);
            }}
            className={cn(pill, "hover:border-primary")}
          >
            Remind me daily
          </button>
          <InstallButton label="Add to home screen" />
        </div>
        {remind && <ReminderLinks />}
        {!signedIn && !archive && (
          <p className="mt-4 text-sm text-muted-foreground">
            Your streak is only saved in this browser.{" "}
            <Link to="/auth" className="underline hover:text-foreground">
              Sign in
            </Link>{" "}
            to keep it from today on any device.
          </p>
        )}
      </div>
    </section>
  );
}

function ReminderLinks() {
  const [google, setGoogle] = useState<string>();
  useEffect(() => setGoogle(googleCalendarUrl()), []);
  const link = "rounded-md border px-3 py-2 text-sm hover:border-primary";
  return (
    <div className="mt-3 rounded-lg bg-muted/50 p-3">
      <p className="text-sm text-muted-foreground">
        Adds a 9 AM reminder to your calendar. Delete it there any time.
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <a
          href={google}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("puzzle_reminder", { calendar: "google" })}
          className={link}
        >
          Google Calendar
        </a>
        <a
          href="/daily-puzzle.ics"
          onClick={() => track("puzzle_reminder", { calendar: "ics" })}
          className={link}
        >
          Apple or Outlook
        </a>
      </div>
    </div>
  );
}
