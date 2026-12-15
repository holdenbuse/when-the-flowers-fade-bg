"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { EnemyCard } from "@/components/enemies/enemy-card";
import { CastleMap } from "@/components/map/castle-map";
import { Portrait } from "@/components/portrait";
import { LoadingBloom, PhaseTrack, RestoreProgress } from "@/components/session/parts";
import { Icon, STAT_ICONS } from "@/components/ui/icons";
import { Meter, Panel, StatPill } from "@/components/ui/frame";
import type { DigitalView } from "@/digital/server/view";
import { readJson } from "@/lib/client/read-json";
import type { Phase, PublicEnemy, PublicIntention, PublicPlayer, PublicRoom, PublicSnapshot } from "@/lib/domain/public";
import { phaseLabel, roomLabel } from "@/lib/ui/display";

const RESOURCES = [
  { key: "hp", label: "HP" },
  { key: "ward", label: "Ward" },
  { key: "ap", label: "AP" },
  { key: "mana", label: "Mana" },
  { key: "essence", label: "Essence" },
] as const;

function trackPhase(phase: string): Phase {
  if (phase === "result") return "results";
  if (phase === "preparation" || phase === "intention" || phase === "action" || phase === "library" || phase === "enemy" || phase === "cleanup" || phase === "results") return phase;
  return "action";
}

function publicRooms(view: DigitalView): PublicRoom[] {
  return view.rooms.map((room) => ({
    id: room.id,
    templateId: room.id,
    templateName: room.name,
    theme: room.family,
    x: room.x,
    y: room.y,
    discovery: room.discovered ? "discovered" : "undiscovered",
    restoreStatus: room.lost ? "lost" : room.restored ? "restored" : "unrestored",
    locked: room.kind === "final" && !view.finalUnlocked,
    isEntrance: room.kind === "entrance",
    isLibrary: room.kind === "library",
    isFinal: room.kind === "final",
    countsTowardRestore: room.kind !== "entrance" && room.kind !== "final",
    adjacentIds: room.links,
    enemyIds: view.enemies.filter((enemy) => enemy.roomId === room.id).map((enemy) => enemy.id),
    treasure: null,
  }));
}

function publicPlayers(view: DigitalView): PublicPlayer[] {
  return view.players.map((player, index) => ({
    id: player.id,
    seat: index + 1,
    characterId: player.heroId,
    characterName: player.name,
    isHost: index === 0,
    ready: player.finished,
    phaseReady: player.finished,
    hp: player.hp,
    maxHp: player.maxHp,
    ward: player.ward,
    ap: player.ap,
    mana: player.mana,
    essence: player.essence,
    roomId: player.roomId,
    roomName: view.rooms.find((room) => room.id === player.roomId)?.name ?? null,
    downed: player.downed,
    connected: "online",
  }));
}

function publicEnemies(view: DigitalView): PublicEnemy[] {
  return view.enemies.map((enemy) => ({
    id: enemy.id,
    name: enemy.name,
    family: enemy.family,
    artKey: enemy.artKey,
    blurb: enemy.blurb,
    roomId: enemy.roomId,
    roomName: view.rooms.find((room) => room.id === enemy.roomId)?.name ?? "",
    hp: enemy.hp,
    maxHp: enemy.maxHp,
    ward: enemy.ward,
    marks: enemy.marks,
    defeated: enemy.defeated,
    boss: enemy.boss,
    phaseLabel: enemy.phaseLabel,
    passiveText: enemy.passiveText,
    transitionNote: enemy.forecast ? `Forecast: ${enemy.forecast}` : null,
  }));
}

function intentionFor(enemy: PublicEnemy, round: number, text: string | null): PublicIntention | undefined {
  if (!text) return undefined;
  return {
    id: enemy.id,
    round,
    order: 0,
    enemyInstanceId: enemy.id,
    enemyName: enemy.name,
    text,
    targetLabel: "As written",
    fallbackText: "",
    dependencyNote: null,
    resolution: "pending",
    confirmedBy: [],
    durationText: null,
  };
}

export function DigitalBoard({ sessionId }: { sessionId: string }) {
  const [view, setView] = useState<DigitalView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [seatId, setSeatId] = useState<string | null>(null);
  const [enemyId, setEnemyId] = useState("");
  const [allyId, setAllyId] = useState("");
  const [moveNote, setMoveNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch(`/api/digital/sessions/${sessionId}`);
      const body = await readJson<{ view?: DigitalView; error?: { message?: string } }>(response);
      if (!response.ok || !body.view) {
        setError(body.error?.message ?? "This digital adventure is not on this server.");
        return;
      }
      setError(null);
      setView(body.view);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The castle did not answer.");
    }
  }, [sessionId]);

  useEffect(() => {
    const start = window.setTimeout(() => void load(), 0);
    const pull = window.setInterval(() => void load(), 3000);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(pull);
    };
  }, [load]);

  async function reset() {
    setBusy(true);
    try {
      const response = await fetch(`/api/digital/sessions/${sessionId}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "reset" }) });
      const body = await readJson<{ view?: DigitalView; error?: { message?: string } }>(response);
      if (body.view) setView(body.view);
      if (!response.ok) setError(body.error?.message ?? "The adventure did not reset.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The castle did not answer.");
    } finally {
      setBusy(false);
    }
  }

  if (!view) {
    return (
      <div className="page">
        {error ? (
          <Panel tone="plum" title="The Way Is Barred" icon="lock" headingLevel={1}>
            <p className="error" role="alert">{error}</p>
            <Link className="btn btn-primary" href="/digital"><Icon name="castle" size={18} />Create Adventure</Link>
          </Panel>
        ) : (
          <LoadingBloom message="Opening the castle…" />
        )}
      </div>
    );
  }

  const current = view;
  const mine = current.players.filter((player) => player.yours);
  const responding = current.pending?.seatIds ?? [];
  const availableSeats = responding.length ? mine.filter((player) => responding.includes(player.id)) : mine;
  const seat = availableSeats.find((player) => player.id === seatId) ?? availableSeats.find((player) => !player.finished && !player.downed) ?? availableSeats[0] ?? null;
  const actorId = seat?.id ?? null;
  const rooms = publicRooms(current);
  const players = publicPlayers(current);
  const enemies = publicEnemies(current);
  const room = current.rooms.find((entry) => entry.id === seat?.roomId) ?? null;
  const publicRoom = rooms.find((entry) => entry.id === room?.id) ?? null;
  const here = enemies.filter((enemy) => enemy.roomId === room?.id && !enemy.defeated);
  const elsewhere = enemies.filter((enemy) => enemy.roomId !== room?.id && !enemy.defeated);
  const standing = enemies.filter((enemy) => !enemy.defeated);
  const selected = here.find((enemy) => enemy.id === enemyId) ?? here[0] ?? null;
  const localAllies = current.players.filter((player) => !player.downed && player.roomId === seat?.roomId && (current.players.length === 1 || player.id !== seat?.id));
  const selectedAlly = localAllies.find((player) => player.id === allyId) ?? localAllies[0];
  const canAct = Boolean(seat && !seat.finished && !seat.downed && current.phase === "action" && !current.pending && !current.paused && !current.outcome);
  const canShop = Boolean(seat && !seat.finished && !seat.downed && room?.kind === "library" && here.length === 0 && (current.phase === "action" || current.phase === "library") && !current.pending && !current.paused && !current.outcome);
  const canReact = current.pending?.kind === "reaction" && Boolean(actorId && responding.includes(actorId));
  const links = room?.links.map((id) => current.rooms.find((entry) => entry.id === id)).filter((entry) => entry && (entry.kind !== "final" || current.finalUnlocked)) ?? [];
  const progress = { restoreGoal: current.restoreGoal, restoredCount: current.restored, finalChamberUnlocked: current.finalUnlocked, rooms } as PublicSnapshot;

  async function send(command: Record<string, unknown>) {
    if (!actorId || busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/digital/sessions/${sessionId}/commands`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seatId: actorId, command: { id: `web-${crypto.randomUUID()}`, ...command } }),
      });
      const body = await readJson<{ view?: DigitalView; error?: { message?: string } }>(response);
      if (body.view) setView(body.view);
      if (!response.ok) setError(body.error?.message ?? "That action was refused.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The castle did not answer.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page stack">
      {view.outcome ? (
        <Panel tone={view.outcome.kind === "victory" ? "forest" : "plum"} title={view.outcome.kind === "victory" ? "Victory" : "Defeat"} icon={view.outcome.kind === "victory" ? "lily" : "moon"}>
          <p role="status">{view.outcome.reason}</p>
          <button className="btn-primary" type="button" disabled={busy} onClick={() => void reset()}>Play again</button>
        </Panel>
      ) : null}
      {view.pending?.yours ? (
        <Panel tone="plum" title="A choice is waiting" icon="scroll">
          <p>{view.pending.prompt}</p>
          <div className="button-row">
            {view.pending.options.map((option) => (
              <button key={option.id} className="btn-primary" type="button" disabled={busy || !actorId} onClick={() => void send(view.pending?.kind === "reaction" && option.id === "pass" ? { type: "pass" } : { type: "answer", optionId: option.id })}>{option.label}</button>
            ))}
          </div>
        </Panel>
      ) : null}
      {error ? <p className="error" role="alert">{error}</p> : null}
      <div className="mat-layout">
        <div className="stack">
          <Panel tone="parchment" vines as="header">
            {mine.length > 1 ? (
              <div className="button-row" aria-label="Your heroes">
                {mine.map((player) => (
                  <button key={player.id} type="button" className={player.id === seat?.id ? "btn-primary" : "secondary"} onClick={() => setSeatId(player.id)}>
                    <Portrait artKey={player.heroId} name={player.name} size="sm" round />
                    {player.name}
                  </button>
                ))}
              </div>
            ) : null}
            <div className="mat-header">
              <Portrait artKey={seat?.heroId} name={seat?.name ?? "Hero"} size="fill" />
              <div>
                <h1>{seat?.name ?? "Open seat"}</h1>
                <h2 className="kicker">{room?.name ?? "Castle"}</h2>
                <ul className="mat-facts">
                  <li><Icon name="map" size={16} />{roomLabel(room?.name)}</li>
                  <li><Icon name="flag" size={16} />Round {view.round}</li>
                  <li><Icon name="hourglass" size={16} />{phaseLabel(trackPhase(view.phase))} phase</li>
                  <li><Icon name="moon" size={16} />Fading {view.fading}/10</li>
                  <li><Icon name="lily" size={16} />Restored {view.restored}/{view.restoreGoal}</li>
                </ul>
                {seat?.downed ? <p className="badge badge-danger">Downed</p> : null}
                {view.finalUnlocked ? <p className="badge badge-ready">Final chamber open</p> : null}
              </div>
            </div>
            <PhaseTrack phase={trackPhase(view.phase)} />
            <p className="status-ribbon">
              <span>Code <b aria-label="Join code">{view.id}</b></span>
              <span>Harmony <b>{view.harmony}</b></span>
            </p>
            {here.length === 0 ? <p>No enemies here.</p> : <p>{here.map((enemy) => enemy.name).join(", ")} {here.length === 1 ? "is" : "are"} standing in this room.</p>}
            {view.tutorial ? <p className="small">Tutorial, and it is not written into the Book of Memories. Open Travel and spend 1 AP to enter a linked fight. Play a card, then Strike for 1 damage or Defend for 1 Ward. End the turn so the enemy acts and your AP refreshes. Clear the room, then Restore it. Restore does not cost AP or Mana. The guided prompts are on the main screen.</p> : null}
          </Panel>
          <Panel tone="forest" title={`${phaseLabel(trackPhase(view.phase))} Phase`} icon="hourglass" kicker={`Round ${view.round}`}>
            <p>The castle resolves the cards. Choose the action.</p>
            <div className="button-row">
              <button className="secondary" type="button" disabled={busy || !canAct || (seat?.ap ?? 0) < 1} onClick={() => void send({ type: "defend" })}>Defend</button>
              <button className="secondary" type="button" disabled={busy || !canAct || !room?.cleared || room.restored || room.lost || room.kind === "entrance" || (seat?.ap ?? 0) < 1 || (seat?.mana ?? 0) < 2} onClick={() => void send({ type: "restore" })}>Restore this room</button>
              <button className="btn-primary" type="button" disabled={busy || (!canAct && !canShop)} onClick={() => void send({ type: "finish" })}>Finish turn</button>
            </div>
            <ul className="log-list" aria-label="Activity log">
              {view.log.slice(-4).reverse().map((event) => <li key={event.n}><span>{event.text}</span></li>)}
            </ul>
          </Panel>
        </div>
        <div className="stack">
          {seat ? (
            <div className="resource-ribbon" aria-label="Resource summary">
              {RESOURCES.map((resource) => (
                <StatPill key={resource.key} icon={STAT_ICONS[resource.key]!} label={resource.label} value={resource.key === "hp" ? `${seat.hp}/${seat.maxHp}` : seat[resource.key]} tone={resource.key} />
              ))}
            </div>
          ) : null}
          <Panel tone="parchment" title="Character Mat" icon="heart">
                {seat ? (
                  <>
                    <div className="stat-list">
                      <p><Meter value={seat.hp} max={seat.maxHp} label="HP" /> HP {seat.hp}/{seat.maxHp}</p>
                      <p>Ward {seat.ward} · AP {seat.ap} · Mana {seat.mana} · Essence {seat.essence}</p>
                      <p>Petal {seat.petal} · Momentum {seat.momentum} · Fate {seat.fate}</p>
                    </div>
                    {localAllies.length > 0 ? <label>Ally target <select value={selectedAlly?.id ?? ""} onChange={(event) => setAllyId(event.target.value)}>{localAllies.map((ally) => <option key={ally.id} value={ally.id}>{ally.name}</option>)}</select></label> : null}
                    {seat.heroId === "old-stranger" ? <button className="secondary" type="button" disabled={busy || !canAct} onClick={() => void send({ type: "inspect" })}>Inspect forecast</button> : null}
                    <p className="small">Enemy target: {selected?.name ?? "No enemy selected"}</p>
                    <div className="enemy-row" aria-label="Hand">
                      {seat.hand?.length ? seat.hand.map((card) => (
                        <article key={card.iid} className="enemy-card">
                          <h3 className="enemy-name">{card.name}</h3>
                          <p className="enemy-sub">{card.ap} AP · {card.mana} Mana{card.essence ? ` · ${card.essence} Essence` : ""}</p>
                          <div className="parchment-inset enemy-intent"><p>{card.text}</p></div>
                          {card.timing === "reaction" ? (
                            <button className="btn-primary" type="button" disabled={busy || !canReact || seat.ap < card.ap || seat.mana < card.mana || seat.essence < card.essence} onClick={() => void send({ type: "react", cardIid: card.iid })}>React with {card.name}</button>
                          ) : (
                            <button className="btn-primary" type="button" disabled={busy || !canAct || card.kind === "corruption" || (card.needsEnemy && !selected) || seat.ap < card.ap || seat.mana < card.mana || seat.essence < card.essence} onClick={() => void send({ type: "play", cardIid: card.iid, enemyId: selected?.id, allyId: selectedAlly?.id })}>Play {card.name}</button>
                          )}
                        </article>
                      )) : <p>No cards in hand.</p>}
                    </div>
                    <p className="small muted">Deck {seat.deckCount} · Hand {seat.handCount}. A reaction waits until an enemy is about to act.</p>
                  </>
                ) : <p className="muted">You do not have a seat in this adventure.</p>}
                {current.phase === "library" && !canShop ? <button className="secondary" type="button" disabled={busy} onClick={() => void send({ type: "browse", open: false })}>Return to the room</button> : null}
                {canShop ? (
                  <div className="stack">
                    <p className="kicker">Library market</p>
                    <div className="enemy-row">
                      {view.market.flatMap((row) => row.offers.map((offer) => (
                        <article key={offer.id} className="enemy-card">
                          <h3 className="enemy-name">{offer.name}</h3>
                          <p className="enemy-sub">{offer.price} Essence</p>
                          <div className="parchment-inset enemy-intent"><p>{offer.text}</p></div>
                          <button className="btn-primary" type="button" disabled={busy || !canShop || (seat?.essence ?? 0) < offer.price} onClick={() => void send({ type: offer.kind === "evolution" ? "evolve" : "buy", offerId: offer.id })}>
                            {offer.kind === "evolution" ? "Evolve" : "Buy"} {offer.name}
                          </button>
                        </article>
                      )))}
                    </div>
                  </div>
                ) : null}
              </Panel>
            <Panel tone="forest" title="This Room" icon="swords">
              {here.length === 0 ? <p className="muted">No enemies are in this room. The Grand Hall starts empty.</p> : (
                <div className="enemy-row">
                  {here.map((enemy) => (
                    <EnemyCard
                      key={enemy.id}
                      enemy={enemy}
                      intention={intentionFor(enemy, view.round, view.enemies.find((entry) => entry.id === enemy.id)?.intention ?? null)}
                      selected={enemy.id === selected?.id}
                      onSelect={() => setEnemyId(enemy.id)}
                    />
                  ))}
                </div>
              )}
              {selected ? (
                <button className="btn-primary" type="button" disabled={busy || !canAct || (seat?.ap ?? 0) < 1} onClick={() => void send({ type: "strike", enemyId: selected.id })}>Strike {selected.name}</button>
              ) : null}
            </Panel>
            {elsewhere.length > 0 ? (
              <Panel tone="night" title="Enemies elsewhere" icon="swords">
                <div className="enemy-row">
                  {elsewhere.map((enemy) => (
                    <EnemyCard
                      key={enemy.id}
                      enemy={enemy}
                      intention={intentionFor(enemy, view.round, view.enemies.find((entry) => entry.id === enemy.id)?.intention ?? null)}
                    />
                  ))}
                </div>
                <p className="small muted">You can damage an enemy only while you are in its room.</p>
              </Panel>
            ) : null}
            <Panel tone="forest" title="Castle" icon="castle">
                <RestoreProgress snapshot={progress} />
                <CastleMap
                  rooms={rooms}
                  currentRoomId={seat?.roomId ?? null}
                  players={players}
                  enemies={enemies}
                  disabled={busy || !canAct || (seat?.ap ?? 0) < 1}
                  onMove={(roomId) => {
                    const destination = rooms.find((entry) => entry.id === roomId);
                    if (destination?.locked) {
                      setMoveNote("The final chamber stays locked until enough rooms are restored.");
                      return;
                    }
                    setMoveNote(null);
                    void send({ type: "move", roomId });
                  }}
                />
                <div className="button-row">
                  {links.map((next) => next ? (
                    <button key={next.id} className="btn-primary" type="button" disabled={busy || !canAct || (seat?.ap ?? 0) < 1} onClick={() => void send({ type: "move", roomId: next.id })}>Move to {next.name}</button>
                  ) : null)}
                  {room?.kind === "research" && !room.cleared ? <button className="secondary" type="button" disabled={busy || !canAct || (seat?.ap ?? 0) < 1} onClick={() => void send({ type: "progress" })}>Advance research</button> : null}
                  {room?.kind === "risk" && !room.cleared ? (
                    <>
                      <button className="secondary" type="button" disabled={busy || !canAct} onClick={() => void send({ type: "risk", optionId: "secure" })}>Secure the risk</button>
                      <button className="secondary" type="button" disabled={busy || !canAct} onClick={() => void send({ type: "risk", optionId: "take" })}>Take the risk</button>
                      <button className="secondary" type="button" disabled={busy || !canAct} onClick={() => void send({ type: "risk", optionId: "abandon" })}>Abandon the room</button>
                    </>
                  ) : null}
                </div>
                {moveNote ? <p className="note" role="status">{moveNote}</p> : null}
                {publicRoom ? (
                  <p className="small">
                    {publicRoom.restoreStatus === "restored" ? "This room is restored." : publicRoom.restoreStatus === "lost" ? "This room is lost. You can still walk through it." : "Not yet restored."}
                    {" "}Restore a clear room for 1 AP and 2 Mana. {view.restored} of {view.restoreGoal} restored.
                    {standing.filter((enemy) => enemy.roomId === room?.id).length ? ` Still standing: ${standing.filter((enemy) => enemy.roomId === room?.id).map((enemy) => enemy.name).join(", ")}.` : " No enemies are standing here."}
                  </p>
                ) : null}
              </Panel>
            <Panel tone="night" title="Objectives" icon="flag" kicker={`Round ${view.round}`}>
                <RestoreProgress snapshot={progress} />
                <ol className="phase-list">
                  <li><span>Restore {view.restoreGoal} rooms. {view.finalUnlocked ? "The final chamber is unlocked." : `${view.restored} restored so far.`}</span></li>
                  <li><span>Defeat the boss in the final chamber, then restore that room.</span></li>
                  <li><span>Keep the party standing. Fading is {view.fading} of 10.</span></li>
                </ol>
                <ul className="bullet-list">
                  {view.rooms.filter((entry) => entry.discovered).map((entry) => (
                    <li key={entry.id}><span><strong>{entry.name}</strong> — {entry.restored ? "Restored." : entry.lost ? "Lost." : entry.cleared ? "Clear." : "Not yet restored."}{seat?.roomId === entry.id ? " You are here." : ""}</span></li>
                  ))}
                </ul>
              </Panel>
            <Panel tone="forest" title="Party" icon="party">
                  <ul className="party-list" aria-label="Party">
                    {view.players.map((player) => (
                      <li key={player.id} className={`party-row${player.downed ? " downed" : ""}${player.yours ? " me" : ""}`}>
                        <Portrait artKey={player.heroId} name={player.name} size="sm" />
                        <span className="who">
                          <strong>{player.name}{player.yours ? " (you)" : ""}</strong>
                          <span className="stats">
                            <StatPill icon="heart" label="HP" value={`${player.hp}/${player.maxHp}`} tone="hp" />
                            <StatPill icon="ward" label="Ward" value={player.ward} tone="ward" />
                            <StatPill icon="essence" label="Essence" value={player.essence} tone="essence" />
                          </span>
                          <Meter value={player.hp} max={player.maxHp} label={`${player.name} HP`} />
                          <span>{roomLabel(view.rooms.find((entry) => entry.id === player.roomId)?.name)}{player.downed ? " · downed" : ""} · {player.handCount} cards</span>
                        </span>
                        <span className={`badge ${player.finished ? "badge-ready" : "badge-wait"}`}>{player.finished ? "Finished" : "Acting"}</span>
                      </li>
                    ))}
                  </ul>
                  {view.openSeats.length ? <p className="small">{view.openSeats.map((seatEntry) => seatEntry.name).join(", ")} can still be joined.</p> : null}
                </Panel>
            <Panel tone="parchment" title="Log" icon="scroll">
                  <ul className="log-list" aria-label="Full log">
                    {[...view.log].reverse().map((event) => <li key={event.n}><span>{event.text}</span></li>)}
                  </ul>
                  <p><Link href="/digital">New adventure</Link> · <Link href="/digital/codex">Codex</Link></p>
                  {view.outcome || view.practice ? <button className="secondary" type="button" disabled={busy} onClick={() => void reset()}>Play again</button> : null}
            </Panel>
        </div>
      </div>
    </div>
  );
}
