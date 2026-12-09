"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PublicSnapshot } from "@/lib/domain/public";
import { useSession } from "@/lib/client/use-session";
import { Display } from "@/components/session/display";
import { Lobby } from "@/components/session/lobby";
import { LoadingBloom, StatusRibbon } from "@/components/session/parts";
import { Play } from "@/components/session/play";
import { Results } from "@/components/session/results";
import { Setup } from "@/components/session/setup";
import { Icon } from "@/components/ui/icons";
import { Panel } from "@/components/ui/frame";

type View = "lobby" | "setup" | "play" | "display" | "results";

export function Table({ sessionId, view }: { sessionId: string; view: View }) {
  const router = useRouter();
  const session = useSession(sessionId);
  const { snapshot, viewer } = session;
  useEffect(() => {
    if (!snapshot || !viewer) return;
    const target = destination(snapshot, viewer.role, view);
    if (target !== view) router.replace(`/session/${sessionId}/${target}`);
  }, [router, sessionId, snapshot, view, viewer]);
  if (!snapshot || !viewer) {
    return (
      <div className="page page-narrow">
        {session.error ? (
          <Panel tone="plum" title="The Way Is Barred" icon="lock" headingLevel={1}>
            <p className="error" role="alert">{session.error}</p>
            <p>This page keeps trying. If it stays closed, rejoin with the adventure code. A recovery code brings back this seat if the browser lost it.</p>
            <div className="button-row">
              <Link className="btn btn-primary" href="/join"><Icon name="key" size={18} />Join Adventure</Link>
              <Link className="btn secondary" href="/"><Icon name="castle" size={18} />Main menu</Link>
            </div>
          </Panel>
        ) : (
          <LoadingBloom />
        )}
      </div>
    );
  }
  return (
    <div className="session-page">
      <div className="session-top">
        <StatusRibbon snapshot={snapshot} connected={session.connected} />
        {session.error ? <p className="error" role="alert">{session.error}</p> : null}
        {snapshot.paused ? <p className="alert info"><Icon name="pause" /> The host has paused phase changes.</p> : null}
      </div>
      {view === "lobby" ? <Lobby sessionId={sessionId} snapshot={snapshot} viewer={viewer} recoveryCode={session.recoveryCode} pending={session.pending} send={session.send} /> : null}
      {view === "setup" ? <Setup snapshot={snapshot} viewer={viewer} pending={session.pending} send={session.send} /> : null}
      {view === "play" ? <Play snapshot={snapshot} viewer={viewer} connected={session.connected} pending={session.pending} send={session.send} /> : null}
      {view === "display" ? <Display snapshot={snapshot} /> : null}
      {view === "results" ? <Results snapshot={snapshot} isHost={viewer.isHost} sessionId={sessionId} pending={session.pending} send={session.send} /> : null}
    </div>
  );
}

function destination(snapshot: PublicSnapshot, role: string, view: View): View {
  if (snapshot.status === "completed") return "results";
  if (snapshot.status === "lobby") return "lobby";
  if (role === "display") return "display";
  if (role === "table") return snapshot.status === "setup" || snapshot.phase === "setup" ? "setup" : "display";
  if (snapshot.status === "setup" || snapshot.phase === "setup") return "setup";
  if (view === "lobby" || view === "setup" || view === "results") return "play";
  return view;
}
