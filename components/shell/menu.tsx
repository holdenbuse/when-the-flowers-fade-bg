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
  const [pending, setPending] = useState<string | "all" | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(false);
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

  async function remove(ids: string[]) {
    setDeleting(true);
    setDeleteError(false);
    const removed: string[] = [];
    let failed = false;
    for (const id of ids) {
      try {
        const response = await fetch(`/api/digital/sessions/${id}`, { method: "DELETE" });
        if (response.ok || response.status === 404) removed.push(id);
        else failed = true;
      } catch {
        failed = true;
      }
    }
    setSessions((current) => (current ?? []).filter((session) => !removed.includes(session.id)));
    setDeleteError(failed);
    setPending(null);
    setDeleting(false);
  }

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
          <>
            <ul>
              {sessions.map((session) => (
                <li key={session.id} className="continue-row">
                  <Link className="continue-link" href={`/digital/${session.id}`}>
                    <span>
                      <strong>Round {session.round}</strong>
                      <br />
                      <span className="small">{session.phase}</span>
                    </span>
                  </Link>
                  {pending === session.id ? (
                    <>
                      <button className="secondary" type="button" disabled={deleting} onClick={() => void remove([session.id])}>Delete it</button>
                      <button className="secondary" type="button" disabled={deleting} onClick={() => setPending(null)}>Keep</button>
                    </>
                  ) : (
                    <button className="secondary" type="button" disabled={deleting || pending === "all"} onClick={() => setPending(session.id)}>Delete</button>
                  )}
                </li>
              ))}
            </ul>
            {pending === "all" ? (
              <div className="stack">
                <p>Delete every adventure saved in this browser?</p>
                <div className="button-row">
                  <button className="btn-primary" type="button" disabled={deleting} onClick={() => void remove(sessions.map((session) => session.id))}>Delete them</button>
                  <button className="secondary" type="button" disabled={deleting} onClick={() => setPending(null)}>Keep them</button>
                </div>
              </div>
            ) : (
              <button className="secondary" type="button" disabled={deleting} onClick={() => setPending("all")}>Delete past adventures</button>
            )}
            {deleteError ? <p className="error" role="alert">One adventure could not be deleted. Try again.</p> : null}
          </>
        ) : null}
      </Panel>
    </div>
  );
}
