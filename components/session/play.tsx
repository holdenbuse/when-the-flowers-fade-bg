"use client";

import { useState } from "react";
import { BossIntro } from "@/components/enemies/boss-intro";
import { EnemyCard } from "@/components/enemies/enemy-card";
import { IntentionList, IntentionPanel } from "@/components/enemies/intention-panel";
import { CastleMap } from "@/components/map/castle-map";
import { Portrait } from "@/components/portrait";
import { ActivityLog, PartyRoster, PhaseTrack, RestoreProgress } from "@/components/session/parts";
import { StatControl } from "@/components/stat-control";
import { Icon, STAT_ICONS, type IconName } from "@/components/ui/icons";
import { Panel, SceneArt, StatPill } from "@/components/ui/frame";
import type { PublicPlayer, PublicSnapshot } from "@/lib/domain/public";
import { phaseLabel, playerLabel, readiness, roomLabel } from "@/lib/ui/display";

type Send = (type: string, payload?: Record<string, unknown>) => Promise<boolean>;
type Tab = "character" | "combat" | "castle" | "library" | "log";

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: "character", label: "Character", icon: "heart" },
  { id: "combat", label: "Combat", icon: "swords" },
  { id: "castle", label: "Castle", icon: "castle" },
  { id: "library", label: "Library", icon: "book" },
  { id: "log", label: "Party/Log", icon: "scroll" },
];

const RESOURCES = [
  { key: "hp", label: "HP" },
  { key: "ward", label: "Ward" },
  { key: "ap", label: "AP" },
  { key: "mana", label: "Mana" },
  { key: "essence", label: "Essence" },
] as const;

export function Play({
  snapshot,
  viewer,
  connected,
  pending,
  send,
}: {
  snapshot: PublicSnapshot;
  viewer: { playerId: string | null; isHost: boolean };
  connected: boolean;
  pending: boolean;
  send: Send;
}) {
  const [tab, setTab] = useState<Tab>("character");
  const [introSeen, setIntroSeen] = useState(false);
  const me = snapshot.players.find((player) => player.id === viewer.playerId) ?? null;
  const boss = snapshot.enemies.find((enemy) => enemy.boss && !enemy.defeated) ?? null;
  const current = snapshot.intentions.find((intention) => intention.id === snapshot.currentIntentionId) ?? null;

  function deltaFor(player: PublicPlayer | null, key: string, amount: number, mode: "delta" | "set", cooperative = false) {
    if (!player) return;
    const editingOther = player.id !== viewer.playerId;
    void send("adjust_player", {
      playerId: player.id,
      cooperative: editingOther || cooperative,
      delta: { mode, [key]: amount },
    });
  }

  if (boss && !introSeen) {
    return <BossIntro enemy={boss} onContinue={() => setIntroSeen(true)} />;
  }

  return (
    <div className="stack has-bottom-tabs">
      {snapshot.pendingRoomLoss ? (
        <Panel tone="plum" title="A Restored Room May Be Lost" icon="wither">
          <p>The last standing player in {roomLabel(snapshot.pendingRoomLoss.roomName)} is down. Confirm the proposed room loss, or dismiss it.</p>
          <div className="button-row">
            <button type="button" className="danger" disabled={pending} onClick={() => void send("confirm_room_loss", { roomId: snapshot.pendingRoomLoss!.roomId })}>Confirm room loss</button>
            <button type="button" className="secondary" disabled={pending} onClick={() => void send("dismiss_room_loss")}>Dismiss</button>
          </div>
        </Panel>
      ) : null}
      <div className="mat-layout">
        <div className="stack">
          <MatHeader snapshot={snapshot} me={me} connected={connected} />
          <PhaseControls snapshot={snapshot} me={me} pending={pending} send={send} />
        </div>
        <div className="stack">
          {current && snapshot.phase === "enemy" ? (
            <IntentionPanel
              snapshot={snapshot}
              intention={current}
              viewerPlayerId={viewer.playerId}
              pending={pending}
              onConfirm={() => void send("confirm_intention", { intentionId: current.id })}
            />
          ) : null}
          {me && tab !== "character" ? (
            <div className="resource-ribbon" aria-label="Resource summary">
              {RESOURCES.map((resource) => (
                <StatPill key={resource.key} icon={STAT_ICONS[resource.key]!} label={resource.label} value={resource.key === "hp" ? `${me.hp}/${me.maxHp}` : me[resource.key]} tone={resource.key} />
              ))}
            </div>
          ) : null}
          <div className="mat-tabs" role="tablist" aria-label="Personal mat">
            {TABS.map((item) => (
              <button key={item.id} type="button" role="tab" id={`tab-${item.id}`} aria-controls={`panel-${item.id}`} aria-selected={tab === item.id} onClick={() => setTab(item.id)}>
                <Icon name={item.icon} size={20} />
                {item.label}
              </button>
            ))}
          </div>
          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="stack">
            {tab === "character" ? <CharacterTab me={me} pending={pending} deltaFor={deltaFor} /> : null}
            {tab === "combat" ? <CombatTab snapshot={snapshot} pending={pending} send={send} /> : null}
            {tab === "castle" ? <CastleTab snapshot={snapshot} me={me} pending={pending} send={send} /> : null}
            {tab === "library" ? <LibraryTab snapshot={snapshot} me={me} pending={pending} send={send} deltaFor={deltaFor} /> : null}
            {tab === "log" ? <PartyTab snapshot={snapshot} viewer={viewer} pending={pending} send={send} deltaFor={deltaFor} /> : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function MatHeader({ snapshot, me, connected }: { snapshot: PublicSnapshot; me: PublicPlayer | null; connected: boolean }) {
  const name = me ? playerLabel(me) : "Player";
  return (
    <Panel tone="parchment" vines as="header">
      <div className="mat-header">
        <Portrait artKey={me?.characterId} name={name} size="fill" />
        <div>
          <h1>{name}</h1>
          <ul className="mat-facts">
            <li><Icon name="map" size={16} />{roomLabel(me?.roomName)}</li>
            <li><Icon name="flag" size={16} />Round {snapshot.round || "—"}</li>
            <li><Icon name="hourglass" size={16} />{phaseLabel(snapshot.phase)} phase</li>
            <li><Icon name="check" size={16} />{me?.phaseReady ? "Ready" : "Not ready"}</li>
            <li><span className={connected ? "connection online" : "connection off"}>{connected ? "Connected" : "Reconnecting"}</span></li>
          </ul>
          {me?.downed ? <p className="badge badge-danger">Downed</p> : null}
        </div>
      </div>
      <PhaseTrack phase={snapshot.phase} />
    </Panel>
  );
}

function PhaseControls({ snapshot, me, pending, send }: { snapshot: PublicSnapshot; me: PublicPlayer | null; pending: boolean; send: Send }) {
  const ready = readiness(snapshot);
  const waitingOnIntentions = snapshot.phase === "enemy" && snapshot.currentIntentionId !== null;
  return (
    <Panel tone="forest" title={`${phaseLabel(snapshot.phase)} Phase`} icon="hourglass" kicker={`Round ${snapshot.round}`}>
      <p>{snapshot.phasePrompt}</p>
      {snapshot.phase === "action" ? <p className="small muted">There is no turn order. Act together in any sequence the table agrees on.</p> : null}
      {waitingOnIntentions ? <p className="small note">The phase advances after every intention is confirmed and everyone is ready.</p> : null}
      {snapshot.paused ? <p className="badge badge-plum">Paused by the host</p> : null}
      <div className="ready-bar">
        {me?.phaseReady ? (
          <>
            <p className="badge badge-ready"><Icon name="check" size={14} /> You are ready · {ready.ready} of {ready.total}</p>
            <button type="button" className="secondary btn-lg" disabled={pending} onClick={() => void send("set_phase_ready", { ready: false })}>
              <Icon name="undo" />
              Resume editing
            </button>
          </>
        ) : (
          <button type="button" className="btn-ready btn-lg" disabled={pending || !me} onClick={() => void send("set_phase_ready", { ready: true })}>
            <Icon name="check" />
            Ready for the next phase
          </button>
        )}
      </div>
    </Panel>
  );
}

type DeltaFor = (player: PublicPlayer | null, key: string, amount: number, mode: "delta" | "set", cooperative?: boolean) => void;

function CharacterTab({ me, pending, deltaFor }: { me: PublicPlayer | null; pending: boolean; deltaFor: DeltaFor }) {
  if (!me) return <p className="muted">You do not have a seat at this table.</p>;
  return (
    <Panel tone="parchment" title="Character Mat" icon="heart" label="Character resources">
      <div className="stat-list">
        <StatControl wide label="HP" icon="heart" value={me.hp} max={me.maxHp} disabled={pending} onDelta={(amount) => deltaFor(me, "hp", amount, "delta")} />
        <StatControl wide label="Ward" icon="ward" value={me.ward} disabled={pending} onDelta={(amount) => deltaFor(me, "ward", amount, "delta")} />
        <StatControl wide label="AP" icon="ap" value={me.ap} disabled={pending} onDelta={(amount) => deltaFor(me, "ap", amount, "delta")} />
        <StatControl wide label="Mana" icon="mana" value={me.mana} disabled={pending} onDelta={(amount) => deltaFor(me, "mana", amount, "delta")} />
        <StatControl wide label="Essence" icon="essence" value={me.essence} disabled={pending} onDelta={(amount) => deltaFor(me, "essence", amount, "delta")} />
      </div>
      <p className="small muted">Each button changes the number by one. Innate abilities stay on the physical character card.</p>
    </Panel>
  );
}

function CombatTab({ snapshot, pending, send }: { snapshot: PublicSnapshot; pending: boolean; send: Send }) {
  const active = snapshot.enemies.filter((entry) => !entry.defeated);
  const [enemyId, setEnemyId] = useState(active[0]?.id ?? snapshot.enemies[0]?.id ?? "");
  const enemy = snapshot.enemies.find((entry) => entry.id === enemyId) ?? active[0] ?? null;
  const current = snapshot.intentions.find((entry) => entry.id === snapshot.currentIntentionId) ?? null;
  const adjust = (key: string, amount: number) =>
    enemy && void send("adjust_enemy", { enemyId: enemy.id, delta: { mode: "delta", [key]: amount } });
  const intention = enemy ? snapshot.intentions.find((entry) => entry.enemyInstanceId === enemy.id && entry.resolution === "pending") : undefined;
  return (
    <>
      <Panel tone="night" title="Enemy Intentions" icon="swords" kicker={`Round ${snapshot.round}`}>
        <IntentionList snapshot={snapshot} />
        <p className="small muted">Only this round’s locked intentions are shown. Action pools and future plans stay hidden.</p>
      </Panel>
      <Panel tone="forest" title="Active Enemies" icon="swords">
        {active.length === 0 ? <p className="muted">No enemies are in the fight.</p> : (
          <div className="enemy-row">
            {active.map((entry) => (
              <EnemyCard
                key={entry.id}
                enemy={entry}
                intention={snapshot.intentions.find((item) => item.enemyInstanceId === entry.id && item.resolution === "pending")}
                selected={entry.id === enemy?.id}
                onSelect={() => setEnemyId(entry.id)}
              />
            ))}
          </div>
        )}
        <p className="small muted">Every active enemy is listed. Targets are not limited to your room.</p>
      </Panel>
      {enemy && !enemy.defeated ? (
        <Panel tone="parchment" title={enemy.name} icon={enemy.boss ? "crown" : "swords"} kicker={enemy.boss ? "Boss" : "Enemy"}>
          <div className="intention-head">
            <Portrait artKey={enemy.artKey} name={enemy.name} boss={enemy.boss} size="lg" />
            <div className="stack-sm">
              <p>{enemy.blurb}</p>
              {intention ? <p><span className="kicker">Current intention</span><br />{intention.text}</p> : <p className="muted">No current intention.</p>}
              {enemy.passiveText ? <p><span className="kicker">Passive</span><br />{enemy.passiveText}</p> : null}
              {enemy.boss && enemy.phaseLabel ? <p><span className="kicker">Phase</span><br />{enemy.phaseLabel}</p> : null}
              {enemy.transitionNote ? <p className="note">{enemy.transitionNote}</p> : null}
            </div>
          </div>
          <div className="stat-list">
            <StatControl wide label={`${enemy.name} HP`} icon="heart" value={enemy.hp} max={enemy.maxHp} disabled={pending} onDelta={(amount) => adjust("hp", amount)} />
            <StatControl wide label={`${enemy.name} Ward`} icon="ward" value={enemy.ward} disabled={pending} onDelta={(amount) => adjust("ward", amount)} />
            <StatControl wide label={`${enemy.name} Marks`} icon="sparkle" value={enemy.marks} disabled={pending} onDelta={(amount) => adjust("marks", amount)} />
          </div>
          <p className="small muted">Calculate the effect at the table, change the number by one for each point, then confirm. The app does not calculate it.</p>
        </Panel>
      ) : null}
      {current?.text.includes("minor enemy") ? (
        <Panel tone="plum" title="Confirm a Summoned Minor Enemy" icon="sparkle">
          <p className="small">Only confirm the minor enemy the table placed.</p>
          <div className="button-row">
            <button type="button" disabled={pending} onClick={() => void send("spawn_confirmed", { definitionId: "N02" })}>Confirm Thornling</button>
            <button type="button" disabled={pending} onClick={() => void send("spawn_confirmed", { definitionId: "C01" })}>Confirm Crystal Wisp</button>
            <button type="button" disabled={pending} onClick={() => void send("spawn_confirmed", { definitionId: "F01" })}>Confirm Fading Fragment</button>
          </div>
        </Panel>
      ) : null}
    </>
  );
}

function CastleTab({ snapshot, me, pending, send }: { snapshot: PublicSnapshot; me: PublicPlayer | null; pending: boolean; send: Send }) {
  const [payCost, setPayCost] = useState(true);
  const room = snapshot.rooms.find((entry) => entry.id === me?.roomId) ?? null;
  const proposals = snapshot.proposals;
  return (
    <>
      <Panel tone="forest" title="Castle" icon="castle">
        <RestoreProgress snapshot={snapshot} />
        <CastleMap
          rooms={snapshot.rooms}
          currentRoomId={me?.roomId ?? null}
          players={snapshot.players}
          enemies={snapshot.enemies}
          disabled={pending}
          onMove={(roomId) => {
            if (roomId === me?.roomId) return;
            void send("move", { roomId, payCost });
          }}
        />
        <label className="check-row">
          <input type="checkbox" checked={payCost} onChange={(event) => setPayCost(event.target.checked)} />
          <span>Apply the proposed cost{proposals ? ` (move ${proposals.movementAp} AP, restore ${proposals.restoreAp} AP and ${proposals.restoreMana} Mana)` : ""}. Untick when a physical card changes it.</span>
        </label>
        <p className="small muted">Tap a room next to yours to move there. {snapshot.libraryDiscovered ? "The Library is discovered. You can spend Essence from anywhere." : "The Library room has not been entered."}</p>
      </Panel>
      {room ? (
        <Panel tone="parchment" title={roomLabel(room.templateName)} icon="map" kicker="Your room">
          <p>
            {room.restoreStatus === "restored" ? "Restored." : room.restoreStatus === "lost" ? "Lost. It stays on the map so the castle remains connected." : "Not yet restored."}
            {room.locked ? " The final chamber is locked." : ""}
            {room.isEntrance ? " This is the entrance." : ""}
            {room.isLibrary ? " This is the Library." : ""}
          </p>
          {room.enemyIds.length > 0 ? <p className="small">Enemies from this room are in the global fight.</p> : null}
          {room.treasure ? (
            <div className={`treasure-card${room.treasure.claimed ? " claimed" : ""}`}>
              <span className="chest"><Icon name="chest" size={28} /></span>
              <div className="stack-sm">
                <span className="tier">{room.treasure.tier} treasure</span>
                <strong className="serif" style={{ fontSize: "1.3rem" }}>{room.treasure.name}</strong>
                <p>{room.treasure.instruction}</p>
                {room.treasure.claimed ? <p className="badge">Claimed</p> : (
                  <button type="button" className="btn-primary" disabled={pending} onClick={() => void send("claim_treasure", { treasureId: room.treasure!.id })}>
                    <Icon name="chest" size={18} />
                    Claim treasure
                  </button>
                )}
              </div>
            </div>
          ) : null}
          {room.discovery === "discovered" && room.restoreStatus === "unrestored" && !room.locked ? (
            <button type="button" className="btn-primary btn-lg" disabled={pending} onClick={() => void send("restore", { roomId: room.id, payCost })}>
              <Icon name="lily" />
              Restore room
            </button>
          ) : null}
        </Panel>
      ) : null}
    </>
  );
}

function LibraryTab({ snapshot, me, pending, send, deltaFor }: { snapshot: PublicSnapshot; me: PublicPlayer | null; pending: boolean; send: Send; deltaFor: DeltaFor }) {
  const libraryPhase = snapshot.phase === "library";
  return (
    <Panel tone="night" title="The Library" icon="book" kicker="Ancient archive">
      <SceneArt name="archive" alt="Placeholder illustration of the candlelit Library archive" />
      <div className={libraryPhase ? "parchment-inset" : "inset"}>
        <p className="kicker">{libraryPhase ? "Library phase" : `Now: ${phaseLabel(snapshot.phase)} phase`}</p>
        <p>{libraryPhase ? snapshot.phasePrompt : "The Library phase follows Shared Action. You can still record Essence changes here at any time."}</p>
      </div>
      {me ? (
        <StatControl wide label="Essence" icon="essence" value={me.essence} disabled={pending} onDelta={(amount) => deltaFor(me, "essence", amount, "delta")} />
      ) : null}
      <p className="small muted">
        Essence only. This screen has no cards, prices, purchases, or equipment; those stay with the physical Library. {snapshot.libraryDiscovered ? "The Library is discovered." : "The Library room has not been entered."}
      </p>
      {me ? (
        me.phaseReady ? (
          <button type="button" className="secondary" disabled={pending} onClick={() => void send("set_phase_ready", { ready: false })}>
            <Icon name="undo" size={18} />
            Resume editing
          </button>
        ) : (
          <button type="button" className="btn-ready" disabled={pending} onClick={() => void send("set_phase_ready", { ready: true })}>
            <Icon name="check" size={18} />
            Ready for the next phase
          </button>
        )
      ) : null}
    </Panel>
  );
}

function PartyTab({
  snapshot,
  viewer,
  pending,
  send,
  deltaFor,
}: {
  snapshot: PublicSnapshot;
  viewer: { playerId: string | null; isHost: boolean };
  pending: boolean;
  send: Send;
  deltaFor: DeltaFor;
}) {
  const [cooperative, setCooperative] = useState(false);
  const [targetId, setTargetId] = useState(snapshot.players.find((player) => player.id !== viewer.playerId)?.id ?? viewer.playerId ?? "");
  const [confirming, setConfirming] = useState<"defeat" | "victory" | null>(null);
  const target = snapshot.players.find((entry) => entry.id === targetId) ?? null;
  return (
    <>
      <Panel tone="forest" title="Party" icon="party">
        <PartyRoster snapshot={snapshot} viewerPlayerId={viewer.playerId} />
        <label className="check-row">
          <input type="checkbox" checked={cooperative} onChange={(event) => setCooperative(event.target.checked)} />
          <span>Explicitly edit a teammate</span>
        </label>
        {cooperative ? (
          <div className="stack-sm">
            <label>
              <span className="field-label">Teammate</span>
              <select aria-label="Teammate" value={targetId} onChange={(event) => setTargetId(event.target.value)}>
                {snapshot.players.map((player) => <option key={player.id} value={player.id}>{playerLabel(player)} · HP {player.hp}</option>)}
              </select>
            </label>
            {target ? (
              <>
                <StatControl label={`${playerLabel(target)} HP`} icon="heart" value={target.hp} max={target.maxHp} disabled={pending} onDelta={(amount) => deltaFor(target, "hp", amount, "delta", true)} />
                <StatControl label={`${playerLabel(target)} Ward`} icon="ward" value={target.ward} disabled={pending} onDelta={(amount) => deltaFor(target, "ward", amount, "delta", true)} />
              </>
            ) : null}
          </div>
        ) : null}
      </Panel>
      <Panel tone="parchment" title="Activity Log" icon="scroll">
        <ActivityLog snapshot={snapshot} limit={20} />
        <button type="button" className="secondary" disabled={pending} onClick={() => void send("undo_latest")}>
          <Icon name="undo" size={18} />
          Undo latest reversible edit
        </button>
      </Panel>
      <Panel tone="night" title="Table Actions" icon="flag">
        <p className="small">{snapshot.fadingInstruction}</p>
        <div className="button-row">
          {viewer.isHost ? (
            <button type="button" className="secondary" disabled={pending} onClick={() => void send("host_pause", { paused: !snapshot.paused })}>
              <Icon name={snapshot.paused ? "play" : "pause"} size={18} />
              {snapshot.paused ? "Resume" : "Pause"}
            </button>
          ) : null}
          <button type="button" className="danger" disabled={pending} onClick={() => setConfirming("defeat")}>
            <Icon name="wither" size={18} />
            Declare defeat
          </button>
          <button type="button" className="btn-primary" disabled={pending} onClick={() => setConfirming("victory")}>
            <Icon name="crown" size={18} />
            Confirm victory
          </button>
        </div>
        {confirming ? (
          <div className="parchment-inset stack-sm" role="alertdialog" aria-label={confirming === "defeat" ? "Confirm defeat" : "Confirm victory"}>
            <p>
              {confirming === "defeat"
                ? "Declare defeat only when the physical Fading condition is reached or the table agrees. This ends the adventure for everyone."
                : "Confirm victory only when the table agrees the physical result is won. This ends the adventure for everyone."}
            </p>
            <div className="button-row">
              <button
                type="button"
                className={confirming === "defeat" ? "danger" : "btn-primary"}
                disabled={pending}
                onClick={() => {
                  if (confirming === "defeat") void send("declare_defeat", { kind: "fading" });
                  else void send("confirm_victory", { manual: true, note: "The table confirmed the physical result." });
                  setConfirming(null);
                }}
              >
                {confirming === "defeat" ? "Yes, declare defeat" : "Yes, confirm victory"}
              </button>
              <button type="button" className="secondary" onClick={() => setConfirming(null)}>Cancel</button>
            </div>
          </div>
        ) : null}
      </Panel>
    </>
  );
}
