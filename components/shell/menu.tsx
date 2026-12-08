"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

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
    <div className="page stack">
      <section className="panel stack">
        <h1>When the Flowers Fade</h1>
        <p>A synchronized companion for a cooperative physical adventure. Your cards, your hands, and the Fading tracker stay on the table.</p>
        <div className="button-row">
          <Link className="btn" href="/adventure/new">Create Adventure</Link>
          <Link className="btn secondary" href="/join">Join Adventure</Link>
          <Link className="btn secondary" href="/rules">Rules</Link>
          <Link className="btn secondary" href="/settings">Settings</Link>
        </div>
      </section>
      <section className="panel stack">
        <h2>Continue Adventure</h2>
        {sessions.length === 0 ? <p>No adventure is saved in this browser yet.</p> : null}
        <ul className="stack">
          {sessions.map((session) => (
            <li key={session.id}>
              <Link href={hrefFor(session)}>{session.label} · {session.joinCode} · {session.status} · round {session.round}</Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function hrefFor(session: ListedSession): string {
  if (session.status === "lobby") return `/session/${session.id}/lobby`;
  if (session.status === "setup") return `/session/${session.id}/setup`;
  if (session.status === "completed") return `/session/${session.id}/results`;
  return session.role === "display" ? `/session/${session.id}/display` : `/session/${session.id}/play`;
}
