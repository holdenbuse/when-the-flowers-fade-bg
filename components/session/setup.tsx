"use client";

import { CharacterSelect } from "@/components/characters/character-select";
import { CastleMap } from "@/components/map/castle-map";
import { PartyRoster } from "@/components/session/parts";
import { SeatSwitch, seatIdsOf } from "@/components/session/seat-switch";
import { Icon } from "@/components/ui/icons";
import { Panel, ScreenTitle } from "@/components/ui/frame";
import type { PublicSnapshot } from "@/lib/domain/public";
import { readiness, roomLabel } from "@/lib/ui/display";

type Send = (type: string, payload?: Record<string, unknown>) => Promise<boolean>;

export function Setup({ snapshot, viewer, pending, send }: { snapshot: PublicSnapshot; viewer: { playerId: string | null; seatIds?: string[] }; pending: boolean; send: Send }) {
  const me = snapshot.players.find((player) => player.id === viewer.playerId) ?? null;
  const ready = readiness(snapshot);
  if (me && !me.characterId) {
    return (
      <div className="stack">
        <SeatSwitch snapshot={snapshot} seatIds={seatIdsOf(viewer)} activeId={viewer.playerId} pending={pending} send={send} />
        <CharacterSelect
          snapshot={snapshot}
          me={me}
          pending={pending}
          onClaim={(characterId) => void send("claim_character", { characterId })}
        />
      </div>
    );
  }
  const entrance = snapshot.rooms.find((room) => room.isEntrance);
  const xs = snapshot.rooms.map((room) => room.x);
  const ys = snapshot.rooms.map((room) => room.y);
  const columns = xs.length ? Math.max(...xs) - Math.min(...xs) + 1 : 0;
  const rows = ys.length ? Math.max(...ys) - Math.min(...ys) + 1 : 0;
  return (
    <div className="stack">
      <ScreenTitle title="Table Setup Guide" subtitle="Prepare the physical table before round one" />
      <div className="mat-layout">
        <Panel tone="parchment" title="Before You Begin" icon="scroll" vines>
          <ol className="phase-list">
            <li>
              <span><strong>Collections.</strong> Use these physical collections: {snapshot.collections.join(", ") || "Foundations"}.</span>
            </li>
            <li>
              <span><strong>Room cards.</strong> Lay out {snapshot.rooms.length} room cards on a {columns} by {rows} grid to match the map. Hidden enemies and rewards stay off this screen until a room is entered.</span>
            </li>
            <li>
              <span><strong>Character tokens.</strong> Place every token on {entrance ? roomLabel(entrance.templateName) : "the entrance"}.</span>
            </li>
            <li>
              <span><strong>Fading tracker.</strong> {snapshot.fadingInstruction}</span>
            </li>
            <li>
              <span><strong>Cards.</strong> Shuffle your physical decks. Draw the opening hand only when round 1 preparation begins. Do not enter card names here.</span>
            </li>
            <li>
              <span><strong>Ready.</strong> {snapshot.phasePrompt}</span>
            </li>
          </ol>
          {me ? (
            <button type="button" className="btn-primary btn-lg btn-block" disabled={pending || me.phaseReady} onClick={() => void send("set_phase_ready", { ready: true })}>
              <Icon name="play" />
              {me.phaseReady ? "Waiting for every seated player" : "Begin round 1"}
            </button>
          ) : (
            <p className="inset">Players begin the round from their own seats. This screen stays a display.</p>
          )}
          <p className="small muted center">Ready {ready.ready} of {ready.total}</p>
        </Panel>
        <div className="stack">
          <Panel tone="forest" title="Castle Layout" icon="map">
            <CastleMap rooms={snapshot.rooms} currentRoomId={null} players={snapshot.players} enemies={snapshot.enemies} size="large" />
            <details className="disclosure">
              <summary>Room positions as a list</summary>
              <ol className="bullet-list" aria-label="Room positions">
                {snapshot.rooms.map((room) => (
                  <li key={room.id}>
                    <span>
                      {roomLabel(room.templateName)} — column {room.x + 1}, row {room.y + 1}.
                      {room.isEntrance ? " Entrance." : ""}{room.isLibrary ? " Library." : ""}{room.isFinal ? " Final chamber." : ""}
                    </span>
                  </li>
                ))}
              </ol>
            </details>
          </Panel>
          <Panel tone="forest" title="Party" icon="party">
            <PartyRoster snapshot={snapshot} viewerPlayerId={viewer.playerId} />
          </Panel>
        </div>
      </div>
    </div>
  );
}
