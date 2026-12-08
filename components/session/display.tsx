"use client";

import { useState } from "react";
import { BossIntro } from "@/components/enemies/boss-intro";
import { EnemyCard } from "@/components/enemies/enemy-card";
import { IntentionList, IntentionPanel } from "@/components/enemies/intention-panel";
import { CastleMap } from "@/components/map/castle-map";
import { ActivityLog, PartyRoster, PhaseTrack, RestoreProgress } from "@/components/session/parts";
import { Icon } from "@/components/ui/icons";
import { Panel, ScreenTitle } from "@/components/ui/frame";
import type { PublicSnapshot } from "@/lib/domain/public";
import { phaseLabel, readiness, roomLabel } from "@/lib/ui/display";

export function Display({ snapshot }: { snapshot: PublicSnapshot }) {
  const [expanded, setExpanded] = useState(false);
  const [introSeen, setIntroSeen] = useState(false);
  const ready = readiness(snapshot);
  const active = snapshot.enemies.filter((enemy) => !enemy.defeated);
  const boss = active.find((enemy) => enemy.boss) ?? null;
  const current = snapshot.intentions.find((intention) => intention.id === snapshot.currentIntentionId) ?? null;
  const pendingFor = (enemyId: string) =>
    snapshot.intentions.find((intention) => intention.enemyInstanceId === enemyId && intention.resolution === "pending");
  if (boss && !introSeen) return <BossIntro enemy={boss} onContinue={() => setIntroSeen(true)} />;
  return (
    <div className="stack">
      <header className="display-header">
        <ScreenTitle title="Castle Display" subtitle="Adventure overview · shared" />
        <div className="display-chips">
          <span className="display-chip"><Icon name="flag" /><b>Round {snapshot.round}</b><span>{phaseLabel(snapshot.phase)} phase</span></span>
          <span className="display-chip"><Icon name="lily" /><b>{snapshot.restoredCount} / {snapshot.restoreGoal ?? "—"}</b><span>Restored rooms</span></span>
          <span className="display-chip"><Icon name="party" /><b>{ready.ready} / {ready.total}</b><span>Ready</span></span>
          <span className="display-chip"><Icon name="swords" /><b>{active.length}</b><span>Active enemies</span></span>
        </div>
      </header>
      <Panel tone="night">
        <PhaseTrack phase={snapshot.phase} />
        <p className="center">{snapshot.phasePrompt}</p>
        {snapshot.paused ? <p className="badge badge-plum" style={{ justifySelf: "center" }}>Paused by the host</p> : null}
      </Panel>
      {snapshot.pendingRoomLoss ? (
        <p className="alert info"><Icon name="wither" /> A player must confirm or dismiss the possible loss of {roomLabel(snapshot.pendingRoomLoss.roomName)}.</p>
      ) : null}
      {current && snapshot.phase === "enemy" ? <IntentionPanel snapshot={snapshot} intention={current} large /> : null}
      <div className={`display-layout${expanded ? " expanded" : ""}`}>
        <Panel tone="forest" title="Party" icon="party">
          <PartyRoster snapshot={snapshot} />
        </Panel>
        <Panel tone="forest" title="The Castle" icon="castle">
          <RestoreProgress snapshot={snapshot} />
          <CastleMap rooms={snapshot.rooms} currentRoomId={null} players={snapshot.players} enemies={snapshot.enemies} size="large" />
          <div className="button-row">
          <button type="button" className="secondary" onClick={() => {
            if (document.fullscreenElement) void document.exitFullscreen();
            else void document.documentElement.requestFullscreen();
          }}>
            <Icon name="eye" size={18} />
            Fullscreen
          </button>
          <button type="button" className="secondary" onClick={() => setExpanded(!expanded)} aria-pressed={expanded}>
            <Icon name="map" size={18} />
            {expanded ? "Compact map" : "Expand map"}
          </button>
          </div>
        </Panel>
        <div className="stack display-side">
          {boss ? (
            <Panel tone="plum" title="Boss Encounter" icon="crown" kicker={boss.name}>
              <p className="kicker">Phase · {boss.phaseLabel}</p>
              {boss.passiveText ? <p>{boss.passiveText}</p> : null}
              {boss.transitionNote ? <p className="note">{boss.transitionNote}</p> : null}
            </Panel>
          ) : null}
          <Panel tone="night" title="Current Enemies" icon="swords">
            {active.length === 0 ? <p className="muted">No enemies are in the fight.</p> : (
              <div className="enemy-row">
                {active.map((enemy) => <EnemyCard key={enemy.id} enemy={enemy} intention={pendingFor(enemy.id)} compact />)}
              </div>
            )}
          </Panel>
          <Panel tone="parchment" title="Recent Activity" icon="scroll">
            <ActivityLog snapshot={snapshot} limit={8} />
          </Panel>
        </div>
      </div>
      <Panel tone="night" title="Enemy Intentions This Round" icon="eye">
        <IntentionList snapshot={snapshot} />
        <p className="small muted">This display shows only current public intentions. It never asks for or shows the Fading tracker’s value.</p>
      </Panel>
    </div>
  );
}
