"use client";

import { Portrait } from "@/components/portrait";
import { Icon, type IconName } from "@/components/ui/icons";
import type { PublicEnemy, PublicPlayer, PublicRoom } from "@/lib/domain/public";
import { playerLabel, roomLabel } from "@/lib/ui/display";

const THEME_ICONS: Record<string, IconName> = {
  nature: "leaf",
  crystal: "mana",
  spirit: "lantern",
  royal: "castle",
  fading: "moon",
};

function roomIcon(room: PublicRoom): IconName {
  if (room.locked) return "lock";
  if (room.restoreStatus === "lost") return "wither";
  if (room.isFinal) return "crown";
  if (room.isEntrance) return "door";
  if (room.isLibrary) return "book";
  if (room.discovery === "undiscovered") return "question";
  if (room.restoreStatus === "restored") return "lily";
  return THEME_ICONS[room.theme] ?? "castle";
}

function roomState(room: PublicRoom): string {
  if (room.locked) return "Locked";
  if (room.restoreStatus === "lost") return "Lost";
  if (room.restoreStatus === "restored") return "Restored";
  return room.discovery === "discovered" ? "Discovered" : "Undiscovered";
}

function roleLabel(room: PublicRoom): string | null {
  if (room.isFinal) return "Final chamber";
  if (room.isLibrary) return "Library";
  if (room.isEntrance) return "Start";
  return null;
}

export function CastleMap({
  rooms,
  currentRoomId,
  onMove,
  disabled,
  players = [],
  enemies = [],
  size = "compact",
  legend = true,
}: {
  rooms: PublicRoom[];
  currentRoomId: string | null;
  onMove?: (roomId: string) => void;
  disabled?: boolean;
  players?: PublicPlayer[];
  enemies?: PublicEnemy[];
  size?: "compact" | "large";
  legend?: boolean;
}) {
  if (rooms.length === 0) return <p className="muted">The castle appears when the host starts the adventure.</p>;
  const cell = size === "large" ? 132 : 100;
  const tile = Math.round(cell * 0.76);
  const pad = 14;
  const minX = Math.min(...rooms.map((room) => room.x));
  const minY = Math.min(...rooms.map((room) => room.y));
  const maxX = Math.max(...rooms.map((room) => room.x));
  const maxY = Math.max(...rooms.map((room) => room.y));
  const width = (maxX - minX + 1) * cell + pad * 2;
  const height = (maxY - minY + 1) * cell + pad * 2;
  const center = (room: PublicRoom) => ({
    x: pad + (room.x - minX) * cell + cell / 2,
    y: pad + (room.y - minY) * cell + cell / 2,
  });
  const byId = new Map(rooms.map((room) => [room.id, room]));
  const edges: [PublicRoom, PublicRoom][] = [];
  for (const room of rooms) {
    for (const otherId of room.adjacentIds) {
      const other = byId.get(otherId);
      if (other && room.id < other.id) edges.push([room, other]);
    }
  }
  const current = currentRoomId ? byId.get(currentRoomId) ?? null : null;
  return (
    <div className="stack-sm">
      <div className="map-scroll" role="group" aria-label="Castle map">
        <div className="map-board" style={{ width, height }}>
          <svg className="map-paths" width={width} height={height} aria-hidden focusable="false">
            {edges.map(([a, b]) => {
              const p = center(a);
              const q = center(b);
              const lit = a.discovery === "discovered" && b.discovery === "discovered";
              return (
                <g key={`${a.id}-${b.id}`}>
                  <line className="path-under" x1={p.x} y1={p.y} x2={q.x} y2={q.y} />
                  <line className={`path-gold${lit ? " lit" : ""}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} />
                  {lit ? <line className="path-dots" x1={p.x} y1={p.y} x2={q.x} y2={q.y} /> : null}
                </g>
              );
            })}
          </svg>
          {rooms.map((room) => {
            const here = room.id === currentRoomId;
            const adjacent = current ? current.adjacentIds.includes(room.id) || room.adjacentIds.includes(current.id) : false;
            const point = center(room);
            const occupants = players.filter((player) => player.roomId === room.id);
            const roomEnemies = enemies.filter((enemy) => enemy.roomId === room.id);
            const activeEnemies = roomEnemies.filter((enemy) => !enemy.defeated);
            const cleared = room.discovery === "discovered" && roomEnemies.length > 0 && activeEnemies.length === 0;
            const hasTreasure = Boolean(room.treasure && !room.treasure.claimed);
            const role = roleLabel(room);
            const state = cleared ? "Clear" : roomState(room);
            const status = [
              room.discovery === "discovered" ? null : "undiscovered",
              room.restoreStatus === "unrestored" ? null : room.restoreStatus,
              room.locked ? "locked" : null,
            ].filter(Boolean).join(" ");
            const label = [
              roomLabel(room.templateName),
              role,
              room.discovery,
              room.restoreStatus,
              room.locked ? "locked" : null,
              activeEnemies.length ? `${activeEnemies.length} active ${activeEnemies.length === 1 ? "enemy" : "enemies"}` : cleared ? "cleared, enemies stay defeated" : null,
              hasTreasure ? "treasure waiting" : null,
              occupants.length ? `present: ${occupants.map(playerLabel).join(", ")}` : null,
              here ? "you are here" : null,
            ].filter(Boolean).join(", ");
            return (
              <button
                key={room.id}
                type="button"
                className={`room-tile ${status || "discovered"}${here ? " here" : ""}${onMove && adjacent ? " reachable" : ""}`}
                style={{ left: point.x - tile / 2, top: point.y - tile / 2, width: tile, height: tile }}
                disabled={disabled || !onMove || (!here && !adjacent)}
                onClick={() => onMove?.(room.id)}
                aria-label={label}
                title={label}
              >
                <Icon name={roomIcon(room)} size={size === "large" ? 24 : 20} className="icon room-icon" />
                <span className="room-name">{roomLabel(room.templateName)}</span>
                <span className="room-state">{role ? `${role.split(" ")[0]} · ${state}` : state}</span>
                {activeEnemies.length || hasTreasure ? (
                  <span className="room-marks" aria-hidden>
                    {activeEnemies.length ? <span className="room-mark enemy"><Icon name="swords" size={13} /></span> : null}
                    {hasTreasure ? <span className="room-mark"><Icon name="chest" size={13} /></span> : null}
                  </span>
                ) : null}
                {occupants.length ? (
                  <span className="room-tokens" aria-hidden>
                    {occupants.map((player) => (
                      <span key={player.id} className="room-token" title={playerLabel(player)}>
                        <Portrait artKey={player.characterId} name={playerLabel(player)} size="sm" />
                      </span>
                    ))}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
      {legend ? <MapLegend /> : null}
    </div>
  );
}

export function MapLegend() {
  return (
    <div className="map-legend" aria-label="Map legend">
      <span><i className="legend-swatch restored" />Restored</span>
      <span><i className="legend-swatch discovered" />Discovered</span>
      <span><i className="legend-swatch undiscovered" />Undiscovered</span>
      <span><i className="legend-swatch lost" />Lost</span>
      <span><i className="legend-swatch locked" />Locked</span>
      <span><Icon name="swords" size={16} />Active enemy</span>
      <span><Icon name="chest" size={16} />Treasure</span>
    </div>
  );
}
