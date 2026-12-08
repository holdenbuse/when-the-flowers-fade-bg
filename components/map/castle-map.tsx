"use client";

import type { PublicRoom } from "@/lib/domain/public";

export function CastleMap({
  rooms,
  currentRoomId,
  onMove,
  disabled,
}: {
  rooms: PublicRoom[];
  currentRoomId: string | null;
  onMove?: (roomId: string) => void;
  disabled?: boolean;
}) {
  if (rooms.length === 0) return <p>The castle appears when the host starts the adventure.</p>;
  const maxX = Math.max(...rooms.map((room) => room.x));
  const maxY = Math.max(...rooms.map((room) => room.y));
  const width = (maxX + 1) * 92;
  const height = (maxY + 1) * 92;
  return (
    <div className="map-scroll" role="group" aria-label="Castle map">
      <div className="map-board" style={{ width, height }}>
        {rooms.map((room) => {
          const here = room.id === currentRoomId;
          const adjacent = currentRoomId ? room.adjacentIds.includes(currentRoomId) || rooms.find((entry) => entry.id === currentRoomId)?.adjacentIds.includes(room.id) : false;
          return (
            <button
              key={room.id}
              type="button"
              className={`map-room secondary${here ? " here" : ""}`}
              style={{ left: room.x * 92, top: room.y * 92 }}
              disabled={disabled || !onMove || (!here && !adjacent)}
              onClick={() => onMove?.(room.id)}
              aria-label={`${room.templateName}, ${room.discovery}, ${room.restoreStatus}${room.locked ? ", locked" : ""}${here ? ", you are here" : ""}`}
            >
              {room.templateName.replace("Placeholder — ", "")}
              <br />
              {room.isFinal ? "Final" : room.isLibrary ? "Library" : room.isEntrance ? "Entrance" : room.discovery}
            </button>
          );
        })}
      </div>
    </div>
  );
}
