"use client";

import type { PublicSnapshot } from "@/lib/domain/public";
import { playerLabel } from "@/lib/ui/display";

type Send = (type: string, payload?: Record<string, unknown>) => Promise<boolean>;

export function seatIdsOf(viewer: { playerId: string | null; seatIds?: string[] }): string[] {
  if (viewer.seatIds?.length) return viewer.seatIds;
  return viewer.playerId ? [viewer.playerId] : [];
}

export function SeatSwitch({
  snapshot,
  seatIds,
  activeId,
  pending,
  send,
}: {
  snapshot: PublicSnapshot;
  seatIds: string[];
  activeId: string | null;
  pending: boolean;
  send: Send;
}) {
  if (seatIds.length < 2) return null;
  return (
    <div className="stack-sm">
      <p className="small muted">Switch to act, move, and claim as that character. Ready applies to every character on this device.</p>
      <div className="combat-tabs" role="tablist" aria-label="Your characters">
        {seatIds.map((id) => {
          const player = snapshot.players.find((entry) => entry.id === id);
          const selected = id === activeId;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={selected}
              disabled={pending}
              onClick={() => void send("switch_seat", { playerId: id })}
            >
              {player ? playerLabel(player) : "Seat"}
            </button>
          );
        })}
      </div>
    </div>
  );
}
