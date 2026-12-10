"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { Panel } from "@/components/ui/frame";
import { Flourish, Lily, PetalDrift } from "@/components/ui/ornaments";
import { readJson } from "@/lib/client/read-json";

interface ListedGame {
  id: string;
  round: number;
  phase: string;
}

export function Menu() {
  const [sessions, setSessions] = useState<ListedGame[] | null>(null);
  const [listError, setListError] = useState(false);
  useEffect(() => {
    void (async () => {
      try {
        const response = await fetch("/api/digital/sessions");
        if (!response.ok) throw new Error("sessions unavailable");
        const body = await readJson<{ sessions?: ListedGame[] }>(response);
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
          <p className="menu-kicker">THE ADVENTURE</p>
          <Flourish width={260} />
          <p className="menu-tag">A Cooperative Adventure</p>
        </div>
        <nav className="menu-actions" aria-label="Adventure">
          <Link className="menu-plaque" href="/digital">
            <Icon name="castle" size={44} />
            <span>
              <span className="menu-plaque-title">Create Adventure</span>
              <br />
              <span className="menu-plaque-sub">Start a new cooperative game</span>
            </span>
            <Icon name="arrow" size={28} />
          </Link>
          <Link className="menu-plaque" href="/digital/join">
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
          <Link className="btn secondary" href="/settings"><Icon name="gear" size={18} />Settings</Link>
        </div>
      </section>
      <Panel tone="parchment" title="Continue Adventure" icon="bookmark" className="continue-list">
        <div id="continue" />
        {sessions === null ? <p className="muted">Looking for adventures in this browser…</p> : null}
        {listError ? <p className="error" role="alert">This browser could not reach the castle. Check your connection, then reload. A failed lookup does not start a new adventure.</p> : null}
        {sessions?.length === 0 && !listError ? (
          <p className="muted">No adventure is open in this browser yet. Create one or join with a code.</p>
        ) : null}
        {sessions?.length ? (
          <ul>
            {sessions.map((session) => (
              <li key={session.id}>
                <Link className="continue-link" href={`/digital/${session.id}`}>
                  <span>
                    <strong>Round {session.round}</strong>
                    <br />
                    <span className="small">{session.phase}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </Panel>
    </div>
  );
}
