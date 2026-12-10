"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { Panel } from "@/components/ui/frame";
import { Flourish, Lily, PetalDrift } from "@/components/ui/ornaments";
import { phaseLabel } from "@/lib/ui/display";
import type { Phase } from "@/lib/domain/public";

interface ListedSession {
  id: string;
  joinCode: string;
  status: string;
  phase: string;
  round: number;
  role: string;
  label: string;
  lastSeen?: string;
}

export function Menu() {
  const [sessions, setSessions] = useState<ListedSession[] | null>(null);
  const [listError, setListError] = useState(false);
  useEffect(() => {
    void (async () => {
      try {
        await fetch("/api/auth/anonymous", { method: "POST" });
        const response = await fetch("/api/sessions");
        if (!response.ok) throw new Error("sessions unavailable");
        const body = (await response.json()) as { sessions?: ListedSession[] };
        setSessions(body.sessions ?? []);
      } catch {
        setListError(true);
        setSessions([]);
      }
    })();
  }, []);
  return (
    <div className="menu-stage">
      <PetalDrift />
      <section className="menu-arch" aria-labelledby="menu-title">
        <span className="scene-backdrop" aria-hidden />
        <div className="menu-title">
          <Lily size={92} className="lily-crest" />
          <h1 id="menu-title">When the<br />Flowers Fade</h1>
          <p className="menu-kicker">DIGITAL COMPANION</p>
          <Flourish width={260} />
          <p className="menu-tag">A Cooperative Tabletop Adventure</p>
        </div>
        <nav className="menu-actions" aria-label="Adventure">
          <Link className="menu-plaque" href="/adventure/new">
            <Icon name="castle" size={44} />
            <span>
              <span className="menu-plaque-title">Create Adventure</span>
              <br />
              <span className="menu-plaque-sub">Start a new cooperative game</span>
            </span>
            <Icon name="arrow" size={28} />
          </Link>
          <Link className="menu-plaque" href="/join">
            <Icon name="party" size={44} />
            <span>
              <span className="menu-plaque-title">Join Adventure</span>
              <br />
              <span className="menu-plaque-sub">Enter a code to join a game</span>
            </span>
            <Icon name="arrow" size={28} />
          </Link>
        </nav>
        <div className="menu-minor">
          <Link className="btn secondary" href="#continue"><Icon name="bookmark" size={18} />Continue Adventure</Link>
          <Link className="btn secondary" href="/rules"><Icon name="question" size={18} />How to Play</Link>
          <Link className="btn secondary" href="/digital">Digital game</Link>
          <Link className="btn secondary" href="/settings"><Icon name="gear" size={18} />Settings</Link>
        </div>
      </section>
      <Panel tone="parchment" title="Continue Adventure" icon="bookmark" className="continue-list">
        <div id="continue" />
        {sessions === null ? <p className="muted">Looking for adventures in this browser…</p> : null}
        {listError ? <p className="error" role="alert">This browser could not reach the castle. Check your connection, then reload. A failed lookup does not start a new adventure.</p> : null}
        {sessions?.length === 0 && !listError ? (
          <p className="muted">No adventure is open in this browser yet. Create one, join with a game code, or <Link href="/join">recover a seat</Link> with the recovery code from this seat.</p>
        ) : null}
        {sessions?.length ? (
          <ul>
            {sessions.map((session) => (
              <li key={session.id}>
                <Link className="continue-link" href={hrefFor(session)}>
                  <span>
                    <strong>{session.label}</strong>
                    <br />
                    <span className="small">{session.role === "display" ? "Shared display" : session.role === "table" ? "Table" : "Player"} · {session.status} · {session.round ? `Round ${session.round} · ` : ""}{phaseLabel(session.phase as Phase)}{session.lastSeen ? ` · last active ${new Date(session.lastSeen).toLocaleString()}` : ""}</span>
                  </span>
                  <span className="badge">{session.joinCode}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </Panel>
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
