"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActivityLog, PartyRoster } from "@/components/session/parts";
import { Icon } from "@/components/ui/icons";
import { Panel } from "@/components/ui/frame";
import { Flourish, Lily, PetalDrift } from "@/components/ui/ornaments";
import type { PublicSnapshot } from "@/lib/domain/public";

export function Results({
  snapshot,
  isHost,
  sessionId,
  pending = false,
  send,
}: {
  snapshot: PublicSnapshot;
  isHost: boolean;
  sessionId: string;
  pending?: boolean;
  send?: (type: string, payload?: Record<string, unknown>) => Promise<boolean>;
}) {
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const victory = snapshot.outcome?.kind === "victory";
  const stats = [
    { label: "Rounds recorded", value: snapshot.round, icon: "flag" as const },
    { label: "Rooms restored", value: snapshot.restoredCount, icon: "lily" as const },
    { label: "Rooms lost", value: snapshot.rooms.filter((room) => room.restoreStatus === "lost").length, icon: "wither" as const },
    { label: "Enemies defeated", value: snapshot.enemies.filter((enemy) => enemy.defeated).length, icon: "swords" as const },
  ];
  return (
    <div className="stack" style={{ position: "relative" }}>
      {victory ? <PetalDrift count={9} /> : null}
      <Panel tone={victory ? "forest" : "plum"} vines className={`results-hero ${victory ? "victory" : "defeat"}`}>
        {victory ? <Lily size={110} /> : <Icon name="wither" size={84} />}
        <p className="kicker">{victory ? "The castle blooms again" : "The flowers have faded"}</p>
        <h1>{victory ? "Victory" : "Defeat"}</h1>
        <Flourish width={260} />
        <p>{snapshot.outcome?.reason}</p>
        <div className="results-stats">
          {stats.map((stat) => (
            <span key={stat.label} className="display-chip">
              <Icon name={stat.icon} />
              <b>{stat.value}</b>
              <span>{stat.label}</span>
            </span>
          ))}
        </div>
      </Panel>
      <Panel tone="forest" title="The Party" icon="party">
        <PartyRoster snapshot={snapshot} showEssence />
      </Panel>
      <Panel tone="parchment" title="The Final Chronicle" icon="scroll">
        <p className="small muted">Contributions below are only numeric edits in the log. Cards played are not tracked.</p>
        <ActivityLog snapshot={snapshot} limit={12} />
      </Panel>
      <Panel tone="parchment" title="Play again?" icon="play">
        <p>The same party keeps these characters and settings. A new castle is generated, and everyone starts again in the Grand Hall.</p>
        {isHost && send ? (
          <button type="button" className="btn-primary btn-lg" disabled={pending} onClick={() => void send("play_again")}>
            <Icon name="play" />
            Play again
          </button>
        ) : (
          <p className="small muted">The host starts the next adventure.</p>
        )}
      </Panel>
      <div className="button-row" style={{ justifyContent: "center" }}>
        <Link className="btn btn-primary btn-lg" href="/">
          <Icon name="castle" />
          Return to menu
        </Link>
        {isHost ? (
          confirmDelete ? (
            <>
              <button type="button" className="danger" onClick={() => void fetch(`/api/sessions/${sessionId}`, { method: "DELETE" }).then(() => router.push("/"))}>Yes, delete this adventure</button>
              <button type="button" className="secondary" onClick={() => setConfirmDelete(false)}>Keep it</button>
            </>
          ) : (
            <button type="button" className="secondary" onClick={() => setConfirmDelete(true)}>Delete this adventure</button>
          )
        ) : null}
      </div>
    </div>
  );
}
