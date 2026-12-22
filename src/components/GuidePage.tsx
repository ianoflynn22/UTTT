import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { Mode } from "@/lib/game";

/** Shared layout for written guide pages (how to play, strategy, mode guides, about). */
export function GuidePage({
  title,
  intro,
  children,
  mode,
}: {
  title: string;
  intro: ReactNode;
  children: ReactNode;
  mode?: Mode;
}) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold">{title}</h1>
      <p className="mt-3 text-muted-foreground">{intro}</p>
      <div className="mt-6 space-y-4 leading-relaxed text-muted-foreground [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground [&_h3]:mt-4 [&_h3]:font-semibold [&_h3]:text-foreground [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_strong]:text-foreground [&_a]:underline [&_a:hover]:text-foreground">
        {children}
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          to="/"
          search={mode ? { mode } : {}}
          className="rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground no-underline"
        >
          Play now
        </Link>
        <Link to="/puzzle" className="rounded-md border px-4 py-2 no-underline">
          Try today's puzzle
        </Link>
      </div>
      <nav className="mt-10 border-t pt-6 text-sm text-muted-foreground">
        <p className="font-semibold text-foreground">More guides</p>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          <li>
            <Link to="/learn" className="hover:text-foreground">
              All guides
            </Link>
          </li>
          <li>
            <Link to="/how-to-play" className="hover:text-foreground">
              How to play
            </Link>
          </li>
          <li>
            <Link to="/openings" className="hover:text-foreground">
              Openings
            </Link>
          </li>
          <li>
            <Link to="/strategy" className="hover:text-foreground">
              Strategy guide
            </Link>
          </li>
          <li>
            <Link to="/glossary" className="hover:text-foreground">
              Glossary
            </Link>
          </li>
          <li>
            <Link to="/ultimate-vs-tic-tac-toe" className="hover:text-foreground">
              Ultimate vs regular
            </Link>
          </li>
          <li>
            <Link to="/ultimate-tic-tac-toe" className="hover:text-foreground">
              Ultimate Tic-Tac-Toe
            </Link>
          </li>
          <li>
            <Link to="/tic-tac-toe-plus" className="hover:text-foreground">
              Tic-Tac-Toe Plus
            </Link>
          </li>
          <li>
            <Link to="/ultimate-tic-tac-toe-plus" className="hover:text-foreground">
              Ultimate Tic-Tac-Toe Plus
            </Link>
          </li>
          <li>
            <Link to="/about" className="hover:text-foreground">
              About UTTT+
            </Link>
          </li>
        </ul>
      </nav>
    </main>
  );
}
