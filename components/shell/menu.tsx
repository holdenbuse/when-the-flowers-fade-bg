"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CreateForm } from "@/components/adventure/create-form";
import { JoinForm } from "@/components/adventure/join-form";

interface ListedSession {
  id: string;
  joinCode: string;
  status: string;
  phase: string;
  round: number;
  role: string;
  label: string;
}

export function Menu() {
  const [sessions, setSessions] = useState<ListedSession[]>([]);
  useEffect(() => {
    void (async () => {
      await fetch("/api/auth/anonymous", { method: "POST" });
      const response = await fetch("/api/sessions");
      const body = (await response.json()) as { sessions?: ListedSession[] };
      setSessions(body.sessions ?? []);
    })();
  }, []);
  return (
    <div className="gate">
      <section className="tome menu-tome">
        <p className="gate-kicker">Digital Companion</p>
        <h1 className="gate-title">When the<br />Flowers Fade</h1>
        <nav className="menu-list" aria-label="Adventure">
          <Link className="menu-link" href="/adventure/new"><MenuIcon kind="create" /> Create Adventure</Link>
          <Link className="menu-link parchment" href="/join"><MenuIcon kind="join" /> Join Adventure</Link>
          <Link className="menu-link parchment" href="#continue"><MenuIcon kind="book" /> Continue Adventure</Link>
          <Link className="menu-link parchment" href="/rules"><MenuIcon kind="book" /> Rulebook &amp; Guides</Link>
          <Link className="menu-link parchment" href="/settings"><MenuIcon kind="gear" /> Settings</Link>
        </nav>
        <div id="continue" className="continue-list">
          <h2>Continue Adventure</h2>
          {sessions.length === 0 ? <p>No adventure is open in this browser yet. Create one, or join with a game code.</p> : null}
          <ul>
            {sessions.map((session) => (
              <li key={session.id}>
                <Link href={hrefFor(session)}>{session.label} · {session.joinCode}</Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <CreateForm embedded />
      <JoinForm embedded />
    </div>
  );
}

function hrefFor(session: ListedSession): string {
  if (session.status === "lobby") return `/session/${session.id}/lobby`;
  if (session.status === "completed") return `/session/${session.id}/results`;
  if (session.role === "display") return `/session/${session.id}/display`;
  if (session.role === "table") return session.status === "setup" ? `/session/${session.id}/setup` : `/session/${session.id}/display`;
  if (session.status === "setup") return `/session/${session.id}/setup`;
  return `/session/${session.id}/play`;
}

function MenuIcon({ kind }: { kind: "create" | "join" | "book" | "gear" }) {
  const common = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, "aria-hidden": true as const };
  if (kind === "create") {
    return <svg {...common}><path d="M12 3l1.6 4.2L18 9l-4.4 1.8L12 15l-1.6-4.2L6 9l4.4-1.8L12 3z" /><path d="M6 16h12" /></svg>;
  }
  if (kind === "join") {
    return <svg {...common}><circle cx="9" cy="9" r="3" /><circle cx="16" cy="10" r="2.2" /><path d="M4 19c.6-2.4 2.4-3.6 5-3.6S13.4 16.6 14 19M14 16.2c1.2-.5 2.3-.4 3.4.2 1 .6 1.6 1.6 1.8 2.6" /></svg>;
  }
  if (kind === "gear") {
    return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="M12 3.5v2.2M12 18.3v2.2M4.8 6.2l1.6 1.6M17.6 16.2l1.6 1.6M3.5 12h2.2M18.3 12h2.2M4.8 17.8l1.6-1.6M17.6 7.8l1.6-1.6" /></svg>;
  }
  return <svg {...common}><path d="M6 5.5h9.5A2.5 2.5 0 0 1 18 8v11H8.5A2.5 2.5 0 0 1 6 16.5v-11z" /><path d="M6 8h12" /></svg>;
}
