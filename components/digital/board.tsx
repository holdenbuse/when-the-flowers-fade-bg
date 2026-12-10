"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Panel } from "@/components/ui/frame";
import type { DigitalView } from "@/digital/server/view";
import { readJson } from "@/lib/client/read-json";

export function DigitalBoard({ sessionId }: { sessionId: string }) {
  const [view, setView] = useState<DigitalView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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

  async function send(seatId: string, command: Record<string, unknown>) {
    if (!view || busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/digital/sessions/${sessionId}/commands`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seatId, command: { id: `web-${view.commandCount + 1}`, ...command } }),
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

  if (!view) return <main className="gate-layout stack"><p>{error ?? "Opening the castle…"}</p></main>;
  const seat = view.players.find((player) => player.yours && !player.finished && !player.downed) ?? view.players.find((player) => player.yours);
  const room = view.rooms.find((entry) => entry.id === seat?.roomId);
  const here = view.enemies.filter((enemy) => enemy.roomId === room?.id && !enemy.defeated);
  const links = room?.links.map((id) => view.rooms.find((entry) => entry.id === id)).filter((entry) => entry && (entry.kind !== "final" || view.finalUnlocked)) ?? [];

  return (
    <main className="gate-layout stack">
      <Panel title={room?.name ?? "Castle"} kicker={`Round ${view.round} · ${view.phase}`}>
        <p>Fading {view.fading}/10 · Harmony {view.harmony} · Restored {view.restored}/{view.restoreGoal}{view.finalUnlocked ? " · Final chamber open" : ""}</p>
        <p><span className="label-font">Join code</span> <span aria-label="Join code">{view.id}</span></p>
        {view.tutorial ? <p>Tutorial: move into a combat room, strike the enemy, then restore the room once it is clear.</p> : null}
        {view.outcome ? <p role="status">{view.outcome.kind === "victory" ? "Victory" : "Defeat"}. {view.outcome.reason}</p> : null}
        {error ? <p className="error" role="alert">{error}</p> : null}
      </Panel>
      {seat ? (
        <Panel title={seat.name}>
          <p>HP {seat.hp}/{seat.maxHp} · Ward {seat.ward} · AP {seat.ap} · Mana {seat.mana} · Essence {seat.essence} · Petal {seat.petal} · Momentum {seat.momentum} · Fate {seat.fate}</p>
          {view.players.filter((player) => !player.yours).map((player) => (
            <p key={player.id}>{player.name} in {view.rooms.find((entry) => entry.id === player.roomId)?.name}: HP {player.hp}/{player.maxHp}, {player.handCount} cards.</p>
          ))}
        </Panel>
      ) : null}
      {view.pending?.yours ? (
        <Panel title="A choice is waiting">
          <p>{view.pending.prompt}</p>
          <div className="stack-sm">
            {view.pending.options.map((option) => (
              <button key={option.id} className="btn" type="button" disabled={busy || !seat} onClick={() => seat && void send(seat.id, view.pending?.kind === "reaction" && option.id === "pass" ? { type: "pass" } : { type: "answer", optionId: option.id })}>{option.label}</button>
            ))}
          </div>
        </Panel>
      ) : null}
      <Panel title="This room">
        {here.length === 0 ? <p>No enemies here.</p> : here.map((enemy) => (
          <p key={enemy.id}>{enemy.name}{enemy.boss ? " (boss)" : ""}: {enemy.hp}/{enemy.maxHp} HP, Ward {enemy.ward}. {enemy.intention ? `Intention: ${enemy.intention}` : "No intention yet."}{enemy.forecast ? ` Forecast: ${enemy.forecast}` : ""}</p>
        ))}
        <div className="stack-sm">
          {links.map((next) => next ? <button key={next.id} className="btn" type="button" disabled={busy || !seat} onClick={() => seat && void send(seat.id, { type: "move", roomId: next.id })}>Move to {next.name}</button> : null)}
          <button className="btn secondary" type="button" disabled={busy || !seat} onClick={() => seat && void send(seat.id, { type: "defend" })}>Defend</button>
          <button className="btn secondary" type="button" disabled={busy || !seat} onClick={() => seat && void send(seat.id, { type: "restore" })}>Restore this room</button>
          {room?.kind === "research" ? <button className="btn secondary" type="button" disabled={busy || !seat} onClick={() => seat && void send(seat.id, { type: "progress" })}>Advance research</button> : null}
          {room?.kind === "risk" && !room.cleared ? (
            <>
              <button className="btn secondary" type="button" disabled={busy || !seat} onClick={() => seat && void send(seat.id, { type: "risk", optionId: "secure" })}>Secure the risk</button>
              <button className="btn secondary" type="button" disabled={busy || !seat} onClick={() => seat && void send(seat.id, { type: "risk", optionId: "take" })}>Take the risk</button>
              <button className="btn secondary" type="button" disabled={busy || !seat} onClick={() => seat && void send(seat.id, { type: "risk", optionId: "abandon" })}>Abandon the room</button>
            </>
          ) : null}
          {here.map((enemy) => (
            <button key={enemy.id} className="btn" type="button" disabled={busy || !seat} onClick={() => seat && void send(seat.id, { type: "strike", enemyId: enemy.id })}>Strike {enemy.name}</button>
          ))}
          <button className="btn secondary" type="button" disabled={busy || !seat} onClick={() => seat && void send(seat.id, { type: "finish" })}>Finish turn</button>
        </div>
      </Panel>
      <Panel title="Hand">
        {seat?.hand?.length ? seat.hand.map((card) => (
          <p key={card.iid}>
            <button className="btn secondary" type="button" disabled={busy || card.kind === "corruption" || card.timing === "reaction"} onClick={() => seat && void send(seat.id, { type: "play", cardIid: card.iid, enemyId: here[0]?.id, allyId: seat.id })}>
              Play {card.name}
            </button>
            {" "}{card.ap} AP, {card.mana} Mana. {card.text}
          </p>
        )) : <p>No cards in hand.</p>}
      </Panel>
      {view.phase === "library" ? (
        <Panel title="Library market">
          {view.market.flatMap((row) => row.offers.map((offer) => (
            <p key={offer.id}>
              <button className="btn" type="button" disabled={busy || !seat} onClick={() => seat && void send(seat.id, { type: offer.kind === "evolution" ? "evolve" : "buy", offerId: offer.id })}>
                {offer.kind === "evolution" ? "Evolve" : "Buy"} {offer.name} for {offer.price}
              </button>
              {" "}{offer.text}
            </p>
          )))}
        </Panel>
      ) : null}
      <Panel title="Log">
        {view.log.map((event) => <p key={event.n}>{event.text}</p>)}
        <p><Link href="/digital">New adventure</Link> · <Link href="/digital/codex">Codex</Link></p>
        {view.outcome || view.practice ? <button className="btn secondary" type="button" disabled={busy} onClick={() => void reset()}>Play again</button> : null}
      </Panel>
    </main>
  );
}
