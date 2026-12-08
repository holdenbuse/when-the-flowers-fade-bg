"use client";

import { Portrait } from "@/components/portrait";
import { Icon } from "@/components/ui/icons";
import { Lily } from "@/components/ui/ornaments";
import { Meter, StatPill } from "@/components/ui/frame";
import type { Phase, PublicPlayer, PublicSnapshot } from "@/lib/domain/public";
import { phaseLabel, playerLabel, readiness, roomLabel, ROUND_PHASES } from "@/lib/ui/display";

export function StatusRibbon({ snapshot, connected }: { snapshot: PublicSnapshot; connected: boolean }) {
  const ready = readiness(snapshot);
  return (
    <p className="status-ribbon" aria-live="polite">
      <span className={connected ? "connection online" : "connection off"}>
        {connected ? "Connected" : "Reconnecting — showing the last authoritative snapshot"}
      </span>
      <span>Round <b>{snapshot.round || "—"}</b></span>
      <span>Phase <b>{phaseLabel(snapshot.phase)}</b></span>
      <span>Ready <b>{ready.ready}/{ready.total}</b></span>
      <span>Code <b>{snapshot.joinCode}</b></span>
      <span className="muted">Rev {snapshot.revision}</span>
    </p>
  );
}

export function PhaseTrack({ phase }: { phase: Phase }) {
  const index = ROUND_PHASES.findIndex((entry) => entry.id === phase);
  return (
    <div className="phase-track" role="img" aria-label={`Round phases. Current phase: ${phaseLabel(phase)}.`}>
      {ROUND_PHASES.map((entry, position) => (
        <span key={entry.id} className={`phase-step${position === index ? " current" : position < index ? " done" : ""}`} aria-hidden>
          <span className="gem" />
          <span className="phase-name">{entry.short}</span>
        </span>
      ))}
    </div>
  );
}

export function RestoreProgress({ snapshot }: { snapshot: PublicSnapshot }) {
  const goal = snapshot.restoreGoal ?? 0;
  const lost = snapshot.rooms.filter((room) => room.restoreStatus === "lost").length;
  return (
    <div className="stack-sm">
      <div className="progress-garland" role="img" aria-label={`Restored ${snapshot.restoredCount} of ${snapshot.restoreGoal ?? "unknown"} rooms`}>
        {Array.from({ length: Math.max(goal, snapshot.restoredCount) }, (_, index) => (
          <span key={index} className={`bud${index < snapshot.restoredCount ? " filled" : ""}`}>
            <Icon name="lily" size={20} />
          </span>
        ))}
      </div>
      <p className="small">
        Restored <b>{snapshot.restoredCount}</b> of <b>{snapshot.restoreGoal ?? "—"}</b>
        {lost ? ` · ${lost} lost` : ""} · {snapshot.finalChamberUnlocked ? "The final chamber is unlocked." : "The final chamber stays locked until the goal is met."}
      </p>
    </div>
  );
}

export function PartyRoster({ snapshot, viewerPlayerId, showEssence = true }: { snapshot: PublicSnapshot; viewerPlayerId?: string | null; showEssence?: boolean }) {
  const lobby = snapshot.status === "lobby";
  return (
    <ul className="party-list" aria-label="Party">
      {snapshot.players.map((player) => (
        <PartyRow key={player.id} player={player} lobby={lobby} me={player.id === viewerPlayerId} showEssence={showEssence} />
      ))}
    </ul>
  );
}

function PartyRow({ player, lobby, me, showEssence }: { player: PublicPlayer; lobby: boolean; me: boolean; showEssence: boolean }) {
  const ready = lobby ? player.ready : player.phaseReady;
  return (
    <li className={`party-row${player.downed ? " downed" : ""}${me ? " me" : ""}`}>
      <Portrait artKey={player.characterId} name={playerLabel(player)} size="sm" />
      <span className="who">
        <strong>{playerLabel(player)}{me ? " (you)" : ""}</strong>
        {lobby ? (
          <span>Seat {player.seat}{player.characterName ? "" : " · choosing a character"}</span>
        ) : (
          <>
            <span className="stats">
              <StatPill icon="heart" label="HP" value={`${player.hp}/${player.maxHp}`} tone="hp" />
              <StatPill icon="ward" label="Ward" value={player.ward} tone="ward" />
              {showEssence ? <StatPill icon="essence" label="Essence" value={player.essence} tone="essence" /> : null}
            </span>
            <Meter value={player.hp} max={player.maxHp} label={`${playerLabel(player)} HP`} />
            <span>{roomLabel(player.roomName)}{player.downed ? " · downed" : ""}</span>
          </>
        )}
      </span>
      <span className="stack-sm" style={{ justifyItems: "end" }}>
        <span className={`badge ${ready ? "badge-ready" : "badge-wait"}`}>{ready ? "Ready" : lobby ? "Not ready" : "Acting"}</span>
        <span className={`connection ${player.connected === "online" ? "online" : "stale"} small`}>{player.connected === "online" ? "Online" : "Away"}</span>
      </span>
    </li>
  );
}

export function LoadingBloom({ message = "Gathering the table…" }: { message?: string }) {
  return (
    <div className="loading-bloom" role="status">
      <Lily size={96} />
      <p>{message}</p>
    </div>
  );
}

export function ActivityLog({ snapshot, limit = 12 }: { snapshot: PublicSnapshot; limit?: number }) {
  const entries = snapshot.recentLog.slice(-limit).reverse();
  if (entries.length === 0) return <p className="muted">Nothing has happened yet.</p>;
  return (
    <ul className="log-list" aria-label="Activity log">
      {entries.map((entry) => (
        <li key={entry.id}>
          <span><span className="actor">{entry.actorName}</span> — {entry.summary}</span>
        </li>
      ))}
    </ul>
  );
}
