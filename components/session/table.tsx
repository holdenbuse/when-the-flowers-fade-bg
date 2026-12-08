"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CHARACTERS } from "@/lib/domain/characters";
import type { PublicPlayer, PublicSnapshot } from "@/lib/domain/public";
import { useSession } from "@/lib/client/use-session";
import { CastleMap } from "@/components/map/castle-map";
import { EnemyCard } from "@/components/enemies/enemy-card";
import { Portrait } from "@/components/portrait";
import { StatControl } from "@/components/stat-control";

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
    return <div className="page">{session.error ? <p className="error">{session.error}</p> : <p>Gathering the table…</p>}</div>;
  }
  return (
    <div className="page stack">
      <p className={session.connected ? "connection online" : "connection off"}>
        {session.connected ? "Connected" : "Stale — showing the last authoritative snapshot"} · Round {snapshot.round || "—"} · {snapshot.phase} · Rev {snapshot.revision}
      </p>
      {session.error ? <p className="error" role="alert">{session.error}</p> : null}
      {snapshot.paused ? <p className="note">The host has paused phase changes.</p> : null}
      {view === "lobby" ? <Lobby sessionId={sessionId} snapshot={snapshot} viewer={viewer} recoveryCode={session.recoveryCode} pending={session.pending} send={session.send} /> : null}
      {view === "setup" ? <Setup snapshot={snapshot} viewer={viewer} pending={session.pending} send={session.send} /> : null}
      {view === "play" ? <Play snapshot={snapshot} viewer={viewer} pending={session.pending} send={session.send} /> : null}
      {view === "display" ? <Display snapshot={snapshot} /> : null}
      {view === "results" ? <Results snapshot={snapshot} isHost={viewer.isHost} sessionId={sessionId} /> : null}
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

function Lobby({
  sessionId,
  snapshot,
  viewer,
  recoveryCode,
  pending,
  send,
}: {
  sessionId: string;
  snapshot: PublicSnapshot;
  viewer: { isHost: boolean; playerId: string | null };
  recoveryCode: string | null;
  pending: boolean;
  send: (type: string, payload?: Record<string, unknown>) => Promise<boolean>;
}) {
  const [qr, setQr] = useState<string | null>(null);
  const [settings, setSettings] = useState(snapshot.settings);
  useEffect(() => {
    void fetch(`/api/sessions/${sessionId}/qr`).then(async (response) => {
      const body = await response.json();
      if (body.dataUrl) setQr(body.dataUrl);
    });
  }, [sessionId]);
  const me = snapshot.players.find((player) => player.id === viewer.playerId);
  return (
    <div className="lobby-board">
      <nav className="tome lobby-side" aria-label="Lobby">
        <Link href="/">Main Menu</Link>
        <p>Adventure code <strong aria-label="Game code">{snapshot.joinCode}</strong></p>
        <p>A shared display does not use a player seat.</p>
      </nav>
      <section className="tome stack">
        <h1>Adventure Lobby</h1>
        <p>{snapshot.settings?.difficultyName} · {snapshot.settings?.complexityName} · {snapshot.settings?.durationLabel}. Seats {snapshot.seatedPlayers}/{snapshot.settings?.playerCount}.</p>
        {viewer.isHost ? <p>This device is the table. It does not take a seat. Only players who join are counted.</p> : null}
        {settings && viewer.isHost ? (
          <div className="grid-2">
            <label>Party size
              <select value={settings.playerCount} onChange={(event) => setSettings({ ...settings, playerCount: Number(event.target.value) })}>
                {[1, 2, 3, 4, 5, 6].map((count) => <option key={count} value={count}>{count}</option>)}
              </select>
            </label>
            <button type="button" className="secondary" disabled={pending} onClick={() => void send("update_settings", { settings })}>Save settings</button>
          </div>
        ) : null}
        {me ? <p>{CHARACTERS.find((character) => character.id === me.characterId)?.summary ?? "Claim one of the seven characters. All seven are available at every complexity."}</p> : null}
        <div className="button-row">
          {me ? <button type="button" className="secondary" disabled={pending || !me.characterId} onClick={() => void send("set_ready", { ready: !me.ready })}>
            {me.ready ? "Not ready" : "Ready"}
          </button> : null}
          {viewer.isHost ? <button type="button" disabled={pending} onClick={() => void send("start_adventure")}>Begin Adventure</button> : null}
        </div>
        {recoveryCode ? <p>Recovery code for this seat, shown once: <strong>{recoveryCode}</strong>. A game code alone cannot take your seat.</p> : null}
      </section>
      <aside className="tome stack">
        <h2>Party ({snapshot.seatedPlayers}/{snapshot.settings?.playerCount ?? "—"})</h2>
        {me ? <div className="button-row">
          {CHARACTERS.map((character) => {
            const taken = snapshot.players.some((player) => player.characterId === character.id);
            const mine = me.characterId === character.id;
            return (
              <button key={character.id} type="button" className={mine ? "chosen" : "secondary"} disabled={pending || (taken && !mine)} onClick={() => void send("claim_character", { characterId: character.id })}>
                {character.name}{taken && !mine ? " claimed" : ""}
              </button>
            );
          })}
        </div> : <p>Players claim characters from their own devices.</p>}
        <ul className="party-list">
          {snapshot.players.map((player) => (
            <li key={player.id}>{player.characterName ?? `Seat ${player.seat}`} · {player.ready ? "ready" : "not ready"} · {player.connected}</li>
          ))}
        </ul>
        {qr ? (
          // Session QR codes are data URLs. They stay as a plain image so Vercel does not optimize them.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt={`QR code for game ${snapshot.joinCode}`} width={160} height={160} />
        ) : null}
      </aside>
    </div>
  );
}

function Setup({ snapshot, viewer, pending, send }: { snapshot: PublicSnapshot; viewer: { playerId: string | null }; pending: boolean; send: (type: string, payload?: Record<string, unknown>) => Promise<boolean> }) {
  const me = snapshot.players.find((player) => player.phaseReady);
  return (
    <section className="stack">
      <div className="panel stack">
        <h1>Setup guide</h1>
        <p>{snapshot.phasePrompt}</p>
        <p>{snapshot.fadingInstruction}</p>
        <p>Physical collections on the table: {snapshot.collections.join(", ") || "Foundations"}.</p>
        <p>Place character tokens on the entrance. Draw the opening hand only when round 1 preparation begins. Do not enter card names here.</p>
        <CastleMap rooms={snapshot.rooms} currentRoomId={null} />
        <ul>
          {snapshot.rooms.map((room) => (
            <li key={room.id}>{room.templateName} at column {room.x + 1}, row {room.y + 1}. {room.isEntrance ? "Entrance." : ""} {room.isLibrary ? "Library." : ""} {room.isFinal ? "Final chamber." : ""}</li>
          ))}
        </ul>
        {viewer.playerId ? <button type="button" disabled={pending} onClick={() => void send("set_phase_ready", { ready: true })}>Begin round 1</button> : <p>Players begin the round from their own seats.</p>}
        {me ? <p>Waiting for every seated player.</p> : null}
      </div>
    </section>
  );
}

function Play({
  snapshot,
  viewer,
  pending,
  send,
}: {
  snapshot: PublicSnapshot;
  viewer: { playerId: string | null; isHost: boolean };
  pending: boolean;
  send: (type: string, payload?: Record<string, unknown>) => Promise<boolean>;
}) {
  const [tab, setTab] = useState<"character" | "combat" | "castle" | "library" | "log">("character");
  const [payCost, setPayCost] = useState(true);
  const [batch, setBatch] = useState<{ kind: "player" | "enemy"; id: string; key: string; amount: number }[]>([]);
  const [targetId, setTargetId] = useState(viewer.playerId);
  const [cooperative, setCooperative] = useState(false);
  const me = snapshot.players.find((player) => player.id === viewer.playerId) ?? null;
  const current = snapshot.intentions.find((intention) => intention.id === snapshot.currentIntentionId) ?? null;
  const selectedEnemy = snapshot.enemies.find((enemy) => !enemy.defeated) ?? snapshot.enemies[0];
  const [enemyId, setEnemyId] = useState(selectedEnemy?.id ?? "");
  const enemy = snapshot.enemies.find((entry) => entry.id === enemyId) ?? selectedEnemy;

  function deltaFor(player: PublicPlayer | null, key: string, amount: number, mode: "delta" | "set") {
    if (!player) return;
    const editingOther = player.id !== viewer.playerId;
    void send("adjust_player", {
      playerId: player.id,
      cooperative: editingOther || cooperative,
      delta: { mode, [key]: amount },
    });
  }

  return (
    <section className="stack">
      <header className="panel">
        <h1>{me?.characterName ?? "Player"}</h1>
        <p>{me?.roomName ?? "No room"} · HP {me?.hp ?? "—"}/{me?.maxHp ?? "—"} · {snapshot.phase}</p>
        <div className="button-row">
          <button type="button" disabled={pending} onClick={() => void send("set_phase_ready", { ready: true })}>Ready for the next phase</button>
          <button type="button" className="secondary" disabled={pending} onClick={() => void send("set_phase_ready", { ready: false })}>Resume editing</button>
        </div>
      </header>
      {current ? (
        <div className="panel combat stack">
          <h2>Current intention</h2>
          <p className="intention">{current.enemyName}: {current.text}</p>
          {current.text.toLowerCase().includes("fading") ? <p>Move the physical tracker if you accept this instruction. Do not type the tracker’s value.</p> : null}
          {current.dependencyNote ? <p>{current.dependencyNote}</p> : null}
          <button type="button" disabled={pending} onClick={() => void send("confirm_intention", { intentionId: current.id })}>Confirm resolved</button>
        </div>
      ) : null}
      {snapshot.pendingRoomLoss ? (
        <div className="panel stack">
          <p>The last standing player in {snapshot.pendingRoomLoss.roomName} is down. Confirm the proposed room loss, or dismiss it.</p>
          <div className="button-row">
            <button type="button" disabled={pending} onClick={() => void send("confirm_room_loss", { roomId: snapshot.pendingRoomLoss!.roomId })}>Confirm room loss</button>
            <button type="button" className="secondary" disabled={pending} onClick={() => void send("dismiss_room_loss")}>Dismiss</button>
          </div>
        </div>
      ) : null}
      {me ? (
        <div className="sticky-stats" aria-label="Quick resources">
          {(["hp", "ward", "ap", "mana", "essence"] as const).map((key) => (
            <div key={key} className="button-row">
              <span>{key.toUpperCase()} {me[key]}</span>
              <button type="button" disabled={pending} aria-label={`${key} plus 1`} onClick={() => deltaFor(me, key, 1, "delta")}>+1</button>
              <button type="button" disabled={pending} aria-label={`${key} minus 1`} onClick={() => deltaFor(me, key, -1, "delta")}>-1</button>
            </div>
          ))}
        </div>
      ) : null}
      <div className="tabs" role="tablist" aria-label="Personal mat">
        {(["character", "combat", "castle", "library", "log"] as const).map((item) => (
          <button key={item} type="button" role="tab" aria-selected={tab === item} onClick={() => setTab(item)}>{item[0]!.toUpperCase() + item.slice(1)}</button>
        ))}
      </div>
      {tab === "character" && me ? (
        <div className="stack">
          <StatControl label="HP" value={me.hp} disabled={pending} onDelta={(amount) => deltaFor(me, "hp", amount, "delta")} onSet={(amount) => deltaFor(me, "hp", amount, "set")} />
          <StatControl label="Maximum HP" value={me.maxHp} disabled={pending} onDelta={(amount) => deltaFor(me, "maxHp", amount, "delta")} onSet={(amount) => deltaFor(me, "maxHp", amount, "set")} />
          <StatControl label="Ward" value={me.ward} disabled={pending} onDelta={(amount) => deltaFor(me, "ward", amount, "delta")} onSet={(amount) => deltaFor(me, "ward", amount, "set")} />
          <StatControl label="AP" value={me.ap} disabled={pending} onDelta={(amount) => deltaFor(me, "ap", amount, "delta")} onSet={(amount) => deltaFor(me, "ap", amount, "set")} />
          <StatControl label="Mana" value={me.mana} disabled={pending} onDelta={(amount) => deltaFor(me, "mana", amount, "delta")} onSet={(amount) => deltaFor(me, "mana", amount, "set")} />
          <StatControl label="Essence" value={me.essence} disabled={pending} onDelta={(amount) => deltaFor(me, "essence", amount, "delta")} onSet={(amount) => deltaFor(me, "essence", amount, "set")} />
          {me.counters.map((counter) => (
            <StatControl key={counter.id} label={counter.label} value={counter.value} disabled={pending} onDelta={(amount) => void send("adjust_player", { playerId: me.id, delta: { mode: "delta", counters: { [counter.id]: amount } } })} onSet={(amount) => void send("adjust_player", { playerId: me.id, delta: { mode: "set", counters: { [counter.id]: amount } } })} />
          ))}
          <label>Notes
            <textarea aria-label="Character notes" defaultValue={me.notes} key={me.notes} onBlur={(event) => void send("adjust_player", { playerId: me.id, delta: { mode: "delta", notes: event.target.value } })} />
          </label>
          <p>Innate effects are not resolved here. Counters are storage only.</p>
        </div>
      ) : null}
      {tab === "combat" ? (
        <div className="stack">
          <div className="enemy-row">
            {snapshot.enemies.filter((entry) => !entry.defeated).map((entry) => (
              <EnemyCard key={entry.id} enemy={entry} intention={snapshot.intentions.find((intention) => intention.enemyInstanceId === entry.id && intention.resolution === "pending")} selected={entry.id === enemy?.id} onSelect={() => setEnemyId(entry.id)} />
            ))}
          </div>
          {enemy ? (
            <div className="grid-2">
              {(["hp", "ward", "marks", "growth", "resonance", "radiance"] as const).map((key) => (
                <StatControl key={key} label={`${enemy.name} ${key}`} value={enemy[key]} disabled={pending} onDelta={(amount) => void send("adjust_enemy", { enemyId: enemy.id, delta: { mode: "delta", [key]: amount } })} onSet={(amount) => void send("adjust_enemy", { enemyId: enemy.id, delta: { mode: "set", [key]: amount } })} />
              ))}
            </div>
          ) : <p>No enemies are in the fight.</p>}
          <div className="panel stack">
            <h2>Batch</h2>
            <p>Use a batch when no intermediate trigger matters. Individual buttons above apply immediately.</p>
            <button type="button" className="secondary" disabled={!enemy || pending} onClick={() => enemy && setBatch([...batch, { kind: "enemy", id: enemy.id, key: "hp", amount: -1 }])}>Add -1 HP for selected enemy</button>
            <button type="button" disabled={pending || batch.length === 0} onClick={() => {
              void send("submit_batch", {
                ops: batch.map((item) => item.kind === "enemy"
                  ? { kind: "enemy", enemyId: item.id, delta: { mode: "delta", [item.key]: item.amount } }
                  : { kind: "player", playerId: item.id, cooperative: true, delta: { mode: "delta", [item.key]: item.amount } }),
              });
              setBatch([]);
            }}>Submit batch</button>
          </div>
          {current?.text.includes("minor enemy") ? (
            <div className="button-row">
              <button type="button" disabled={pending} onClick={() => void send("spawn_confirmed", { definitionId: "N02" })}>Confirm Thornling</button>
              <button type="button" disabled={pending} onClick={() => void send("spawn_confirmed", { definitionId: "C01" })}>Confirm Crystal Wisp</button>
              <button type="button" disabled={pending} onClick={() => void send("spawn_confirmed", { definitionId: "F01" })}>Confirm Fading Fragment</button>
            </div>
          ) : null}
        </div>
      ) : null}
      {tab === "castle" ? (
        <div className="panel stack">
          <label><input type="checkbox" checked={payCost} onChange={(event) => setPayCost(event.target.checked)} /> Apply the proposed movement or restoration cost</label>
          <CastleMap rooms={snapshot.rooms} currentRoomId={me?.roomId ?? null} disabled={pending} onMove={(roomId) => {
            if (roomId === me?.roomId) return;
            void send("move", { roomId, payCost });
          }} />
          {snapshot.rooms.filter((room) => room.id === me?.roomId).map((room) => (
            <div key={room.id} className="stack">
              <p>{room.templateName}. {room.restoreStatus}. {room.locked ? "The final chamber is locked." : ""}</p>
              {room.enemyIds.length > 0 ? <p>Enemies from this room are in the global fight.</p> : null}
              {room.treasure ? <p>{room.treasure.name}: {room.treasure.instruction} {room.treasure.claimed ? "Claimed." : ""}</p> : null}
              {room.treasure && !room.treasure.claimed ? <button type="button" disabled={pending} onClick={() => void send("claim_treasure", { treasureId: room.treasure!.id })}>Claim treasure</button> : null}
              {room.discovery === "discovered" && room.restoreStatus === "unrestored" ? (
                <button type="button" disabled={pending} onClick={() => void send("restore", { roomId: room.id, payCost })}>Restore room</button>
              ) : null}
            </div>
          ))}
          <p>Restored {snapshot.restoredCount} / {snapshot.restoreGoal ?? "—"}. {snapshot.finalChamberUnlocked ? "The final chamber is unlocked." : "The final chamber stays locked until the goal is met."}</p>
          <p>{snapshot.libraryDiscovered ? "The Library is discovered. You can spend Essence from anywhere." : "The Library room has not been entered."}</p>
        </div>
      ) : null}
      {tab === "library" ? (
        <div className="panel stack">
          <h2>Library</h2>
          <p>Your Essence is {me?.essence ?? 0}. This screen has no cards, prices, or equipment.</p>
          <div className="button-row">
            <button type="button" disabled={pending || !me} onClick={() => me && deltaFor(me, "essence", 1, "delta")}>Gain 1</button>
            <button type="button" disabled={pending || !me} onClick={() => me && deltaFor(me, "essence", -1, "delta")}>Spend 1</button>
          </div>
        </div>
      ) : null}
      {tab === "log" ? (
        <div className="panel stack">
          <h2>Party</h2>
          <label><input type="checkbox" checked={cooperative} onChange={(event) => setCooperative(event.target.checked)} /> Explicitly edit a teammate</label>
          <select aria-label="Teammate" value={targetId ?? ""} onChange={(event) => setTargetId(event.target.value)}>
            {snapshot.players.map((player) => <option key={player.id} value={player.id}>{player.characterName ?? `Seat ${player.seat}`} · HP {player.hp}</option>)}
          </select>
          <button type="button" disabled={pending || !cooperative} onClick={() => {
            const player = snapshot.players.find((entry) => entry.id === targetId);
            if (player) deltaFor(player, "hp", -1, "delta");
          }}>Teammate HP -1</button>
          <ul>
            {snapshot.players.map((player) => <li key={player.id}>{player.characterName ?? "Seat"} · HP {player.hp} Ward {player.ward} · {player.connected}{player.downed ? " · downed" : ""}</li>)}
          </ul>
          <h2>Log</h2>
          <ul>
            {snapshot.recentLog.map((entry) => <li key={entry.id}>{entry.actorName}: {entry.summary}</li>)}
          </ul>
          <div className="button-row">
            <button type="button" className="secondary" disabled={pending} onClick={() => void send("undo_latest")}>Undo latest reversible edit</button>
            <button type="button" className="secondary" disabled={pending} onClick={() => void send("set_phase_ready", { ready: true })}>Ready for the next phase</button>
            {viewer.isHost ? <button type="button" className="secondary" disabled={pending} onClick={() => void send("host_pause", { paused: !snapshot.paused })}>{snapshot.paused ? "Resume" : "Pause"}</button> : null}
            <button type="button" className="secondary" disabled={pending} onClick={() => void send("declare_defeat", { kind: "fading" })}>Declare defeat</button>
            <button type="button" disabled={pending} onClick={() => void send("confirm_victory", { manual: true, note: "The table confirmed the physical result." })}>Confirm victory</button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function Display({ snapshot }: { snapshot: PublicSnapshot }) {
  const [expanded, setExpanded] = useState<"map" | "combat" | null>(null);
  return (
    <section className="stack">
      <header className="panel">
        <h1>Shared display</h1>
        <p>Round {snapshot.round} · {snapshot.phase} · Restored {snapshot.restoredCount}/{snapshot.restoreGoal ?? "—"} · Ready {snapshot.players.filter((player) => player.phaseReady || player.ready).length}</p>
      </header>
      <div className="grid-2">
        <div className="panel">
          <h2>Party</h2>
          <ul>
            {snapshot.players.map((player) => (
              <li key={player.id}>
                <Portrait artKey={player.characterId ?? "seat"} name={player.characterName ?? "Seat"} family="royal" />
                {player.characterName ?? `Seat ${player.seat}`} · HP {player.hp}/{player.maxHp} · Ward {player.ward} · Essence {player.essence} · {player.connected}
              </li>
            ))}
          </ul>
        </div>
        <div className="panel">
          <h2>Castle</h2>
          <CastleMap rooms={snapshot.rooms} currentRoomId={null} />
          <button type="button" className="secondary" onClick={() => setExpanded(expanded === "map" ? null : "map")}>{expanded === "map" ? "Compact map" : "Expand map"}</button>
        </div>
      </div>
      <div className="panel combat">
        <h2>Enemies</h2>
        <div className="enemy-row">
          {snapshot.enemies.filter((enemy) => !enemy.defeated).map((enemy) => (
            <EnemyCard key={enemy.id} enemy={enemy} intention={snapshot.intentions.find((intention) => intention.enemyInstanceId === enemy.id && intention.resolution === "pending")} />
          ))}
        </div>
        <button type="button" className="secondary" onClick={() => setExpanded(expanded === "combat" ? null : "combat")}>{expanded === "combat" ? "Compact combat" : "Expand combat"}</button>
        {expanded === "combat" ? (
          <ul>
            {snapshot.intentions.filter((intention) => intention.resolution === "pending").map((intention) => <li key={intention.id}>{intention.enemyName}: {intention.text}</li>)}
          </ul>
        ) : null}
      </div>
      <div className="panel">
        <h2>Recent actions</h2>
        <ul>{snapshot.recentLog.slice(-8).map((entry) => <li key={entry.id}>{entry.actorName}: {entry.summary}</li>)}</ul>
      </div>
    </section>
  );
}

function Results({ snapshot, isHost, sessionId }: { snapshot: PublicSnapshot; isHost: boolean; sessionId: string }) {
  const router = useRouter();
  return (
    <section className="panel stack">
      <h1>{snapshot.outcome?.kind === "victory" ? "Victory" : "Defeat"}</h1>
      <p>{snapshot.outcome?.reason}</p>
      <p>Rounds recorded: {snapshot.round}. Rooms restored: {snapshot.restoredCount}. Rooms lost: {snapshot.rooms.filter((room) => room.restoreStatus === "lost").length}. Enemies defeated: {snapshot.enemies.filter((enemy) => enemy.defeated).length}.</p>
      <p>Contributions below are only numeric edits in the log. Cards played are not tracked.</p>
      <ul>{snapshot.recentLog.slice(-12).map((entry) => <li key={entry.id}>{entry.actorName}: {entry.summary}</li>)}</ul>
      <Link className="btn" href="/">Return to menu</Link>
      {isHost ? <button type="button" className="secondary" onClick={() => void fetch(`/api/sessions/${sessionId}`, { method: "DELETE" }).then(() => router.push("/"))}>Delete this adventure</button> : null}
    </section>
  );
}
